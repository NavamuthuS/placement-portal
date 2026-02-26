// --- Database Initialization ---
const DB = {
    get: (key) => JSON.parse(localStorage.getItem(`scs_${key}`)) || [],
    set: (key, val) => localStorage.setItem(`scs_${key}`, JSON.stringify(val)),
};

// Default data initialize pannuvom
if (!DB.get('users').length) {
    DB.set('users', [
        { email: 'admin@college.edu', password: 'admin', role: 'admin', name: 'System Admin' },
        { email: 'student@college.edu', password: 'student', role: 'student', name: 'John Doe', regno: '2021CSE001', dept: 'CSE', year: '4', cgpa: 8.5 }
    ]);
}
if (!DB.get('applications').length) DB.set('applications', []);
if (!DB.get('notifications').length) DB.set('notifications', []);
if (!DB.get('opportunities').length) {
    DB.set('opportunities', [
        { id: '1', company: 'Google', role: 'Software Engineer', min_cgpa: 8.0, type: 'campus' }
    ]);
}

let currentUser = JSON.parse(localStorage.getItem('scs_current_user')) || null;

// --- App Start ---
function init() {
    renderView();
    setupLogin();
    setupEventListeners();
    lucide.createIcons();
}

function renderView() {
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    if (!currentUser) {
        document.getElementById('view-auth').classList.remove('hidden');
    } else if (currentUser.role === 'admin') {
        document.getElementById('view-admin').classList.remove('hidden');
        renderAdminDashboard();
    } else {
        document.getElementById('view-student').classList.remove('hidden');
        renderStudentDashboard();
    }
}

// --- Login Fix ---
function setupLogin() {
    const loginForm = document.getElementById('login-form');
    if (!loginForm) return;

    loginForm.onsubmit = (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const pass = document.getElementById('login-password').value.trim();
        const role = document.getElementById('login-role').value;

        const users = DB.get('users');
        const user = users.find(u => 
            u.email.toLowerCase() === email.toLowerCase() && 
            u.password === pass && 
            u.role.toLowerCase() === role.toLowerCase()
        );

        if (user) {
            currentUser = user;
            localStorage.setItem('scs_current_user', JSON.stringify(user));
            renderView();
        } else {
            alert('Invalid Credentials! Please check Email/Password/Role');
        }
    };
}

// --- Admin Tab Switching & Rendering ---
function switchAdminTab(tab) {
    console.log("Switching to:", tab);
    
    // Title update
    const titles = {
        'opportunities': 'Campus Opportunities',
        'students': 'Registered Students',
        'notifications': 'Notification Tracker'
    };
    document.getElementById('admin-display-title').innerText = titles[tab];

    // Content visibility fix
    document.getElementById('admin-opportunities-content').classList.toggle('hidden', tab !== 'opportunities');
    document.getElementById('admin-students-content').classList.toggle('hidden', tab !== 'students');
    document.getElementById('admin-notifications-content').classList.toggle('hidden', tab !== 'notifications');

    // Data render pannuvom
    if (tab === 'opportunities') renderAdminDashboard();
    if (tab === 'students') renderAdminStudents();
    if (tab === 'notifications') renderAdminNotifications();
    
    lucide.createIcons();
}

function renderAdminDashboard() {
    const list = document.getElementById('opportunities-list');
    const opps = DB.get('opportunities');
    if (!list) return;

    list.innerHTML = opps.map(opp => `
        <div class="glass-card">
            <h3>${opp.company}</h3>
            <p>Role: ${opp.role || 'Intern'}</p>
            <p>Min CGPA: ${opp.min_cgpa}</p>
            <button class="btn btn-primary" style="margin-top:10px" onclick="processNotifications('${opp.id}')">Notify Students</button>
        </div>
    `).join('');
}

function renderAdminStudents() {
    const tbody = document.querySelector('#students-table tbody');
    if (!tbody) return;
    const students = DB.get('users').filter(u => u.role === 'student');
    
    tbody.innerHTML = students.map(s => `
        <tr>
            <td>${s.name}</td>
            <td>${s.regno}</td>
            <td>${s.dept}</td>
            <td>${s.cgpa}</td>
            <td>Active</td>
        </tr>
    `).join('');
}

function renderAdminNotifications() {
    const tbody = document.querySelector('#notifications-table tbody');
    if (!tbody) return;
    const notifs = DB.get('notifications');
    
    tbody.innerHTML = notifs.slice().reverse().map(n => `
        <tr>
            <td>${n.recipient}</td>
            <td>${n.company}</td>
            <td>${n.type}</td>
            <td>${n.sent_on}</td>
            <td>Sent</td>
        </tr>
    `).join('');
}

// --- Student Logic ---
function renderStudentDashboard() {
    document.getElementById('student-name-display').innerText = `Welcome, ${currentUser.name}`;
    renderStudentOpportunities();
    renderApplicationHistory();
}

function renderStudentOpportunities() {
    const list = document.getElementById('student-opp-list');
    if (!list) return;
    const opps = DB.get('opportunities').filter(o => currentUser.cgpa >= o.min_cgpa);
    const apps = DB.get('applications');

    list.innerHTML = opps.map(opp => {
        const isApplied = apps.find(a => a.student_email === currentUser.email && a.opp_id === opp.id);
        return `
            <div class="glass-card">
                <h3>${opp.company}</h3>
                <p>Role: ${opp.role || 'Intern'}</p>
                <p>Min CGPA: ${opp.min_cgpa}</p>
                ${isApplied 
                    ? `<button class="btn btn-ghost" disabled>Applied</button>` 
                    : `<button class="btn btn-primary" onclick="apply('${opp.id}')">Apply Now</button>`}
            </div>
        `;
    }).join('');
    lucide.createIcons();
}

function apply(id) {
    const apps = DB.get('applications');
    apps.push({
        opp_id: id,
        student_email: currentUser.email,
        date: new Date().toLocaleDateString(),
        status: 'Pending'
    });
    DB.set('applications', apps);
    alert('Applied successfully!');
    renderStudentDashboard();
}

function renderApplicationHistory() {
    const body = document.getElementById('student-history-body');
    if (!body) return;
    const apps = DB.get('applications').filter(a => a.student_email === currentUser.email);
    const opps = DB.get('opportunities');

    body.innerHTML = apps.map(app => {
        const opp = opps.find(o => o.id === app.opp_id);
        return `<tr><td>${opp ? opp.company : 'N/A'}</td><td>${app.date}</td><td>${app.status}</td></tr>`;
    }).join('');
}

// --- Admin Actions ---
function processNotifications(oppId) {
    const opp = DB.get('opportunities').find(o => o.id === oppId);
    const students = DB.get('users').filter(u => u.role === 'student');
    const notifications = DB.get('notifications');

    let count = 0;
    students.forEach(s => {
        if (s.cgpa >= opp.min_cgpa) {
            notifications.push({
                recipient: s.email,
                company: opp.company,
                type: 'Eligible Alert',
                sent_on: new Date().toLocaleString()
            });
            count++;
        }
    });
    DB.set('notifications', notifications);
    alert(`Success! Notifications sent to ${count} students.`);
}

// --- UI Helpers ---
function setupEventListeners() {
    const btnAdd = document.getElementById('btn-add-opportunity');
    if (btnAdd) {
        btnAdd.onclick = () => {
            document.getElementById('modal-container').classList.remove('hidden');
        };
    }
}

function toggleOppFields() {
    const type = document.getElementById('opp-type').value;
    document.getElementById('fields-campus').classList.toggle('hidden', type !== 'campus');
    document.getElementById('fields-internship').classList.toggle('hidden', type !== 'internship');
}

function closeModal() {
    document.getElementById('modal-container').classList.add('hidden');
}

function logout() {
    localStorage.removeItem('scs_current_user');
    location.reload();
}

// Run app
init();