// Hospital Appointment System JavaScript

// Global Variables
let appointments = JSON.parse(localStorage.getItem('appointments')) || [];
let currentAppointmentId = parseInt(localStorage.getItem('currentAppointmentId')) || 1;
let isAdminLoggedIn = false;
let users = JSON.parse(localStorage.getItem('users')) || [];
let currentUserEmail = localStorage.getItem('currentUserEmail') || '';

// Default doctor data by department
const DEFAULT_DOCTORS = {
    cardiology: [
        { id: 'dr001', name: 'Dr. Rajesh Kumar', specialization: 'Interventional Cardiology' },
        { id: 'dr002', name: 'Dr. Priya Sharma', specialization: 'Pediatric Cardiology' },
        { id: 'dr003', name: 'Dr. Amit Patel', specialization: 'Cardiac Surgery' }
    ],
    neurology: [
        { id: 'dr004', name: 'Dr. Sunita Verma', specialization: 'Neurosurgery' },
        { id: 'dr005', name: 'Dr. Vikram Singh', specialization: 'Epilepsy' },
        { id: 'dr006', name: 'Dr. Meena Agarwal', specialization: 'Stroke Care' }
    ],
    orthopedics: [
        { id: 'dr007', name: 'Dr. Ravi Gupta', specialization: 'Joint Replacement' },
        { id: 'dr008', name: 'Dr. Anita Jain', specialization: 'Sports Medicine' },
        { id: 'dr009', name: 'Dr. Suresh Reddy', specialization: 'Spine Surgery' }
    ],
    pediatrics: [
        { id: 'dr010', name: 'Dr. Kavita Das', specialization: 'Neonatal Care' },
        { id: 'dr011', name: 'Dr. Rohit Mehta', specialization: 'Child Development' },
        { id: 'dr012', name: 'Dr. Sita Rao', specialization: 'Pediatric Surgery' }
    ],
    dermatology: [
        { id: 'dr013', name: 'Dr. Neha Chopra', specialization: 'Cosmetic Dermatology' },
        { id: 'dr014', name: 'Dr. Arjun Malhotra', specialization: 'Dermatopathology' },
        { id: 'dr015', name: 'Dr. Pooja Bansal', specialization: 'Pediatric Dermatology' }
    ],
    general: [
        { id: 'dr016', name: 'Dr. Manoj Kumar', specialization: 'Family Medicine' },
        { id: 'dr017', name: 'Dr. Shweta Gupta', specialization: 'Internal Medicine' },
        { id: 'dr018', name: 'Dr. Deepak Sharma', specialization: 'Preventive Medicine' }
    ]
};

// Get doctors from localStorage or use defaults
let doctors = JSON.parse(localStorage.getItem('doctors')) || DEFAULT_DOCTORS;
let nextDoctorId = parseInt(localStorage.getItem('nextDoctorId')) || 19;

// Default admin (used if no saved creds)
const DEFAULT_ADMIN = { username: 'admin', password: 'admin123' };

// Get stored admin creds or default
function getStoredAdmin() {
    try {
        const raw = localStorage.getItem('adminCreds');
        return raw ? JSON.parse(raw) : DEFAULT_ADMIN;
    } catch (e) {
        return DEFAULT_ADMIN;
    }
}

// Save admin creds
function setStoredAdmin(obj) {
    localStorage.setItem('adminCreds', JSON.stringify(obj));
}

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadSampleData();
});

function initializeApp() {
    // Set minimum date for appointment booking
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('appointmentDate').min = tomorrow.toISOString().split('T')[0];
    
    // Load appointments on page load
    loadAppointments();
    updateAdminStats();

    // User UI
    updateUserUI();
    prefillBookingForUser();
}

function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.getAttribute('data-section');
            showSection(section);
            
            // Update active nav link
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            this.classList.add('active');
        });
    });
    
    // Mobile menu toggle
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    
    hamburger?.addEventListener('click', function() {
        navMenu.classList.toggle('active');
    });
    
    // Department change handler
    document.getElementById('department').addEventListener('change', function() {
        updateDoctorsList(this.value);
    });
    
    // Form submission
    document.getElementById('appointmentForm').addEventListener('submit', handleAppointmentSubmission);
    
    // Admin login
    document.getElementById('loginForm').addEventListener('submit', handleAdminLogin);
    
    // Admin logout
    document.getElementById('logoutBtn').addEventListener('click', handleAdminLogout);
    
    // Search functionality
    document.getElementById('searchAppointments')?.addEventListener('input', filterAppointments);
    document.getElementById('adminSearch')?.addEventListener('input', filterAdminAppointments);
    
    // Admin filters
    document.getElementById('statusFilter')?.addEventListener('change', filterAdminAppointments);
    document.getElementById('dateFilter')?.addEventListener('change', filterAdminAppointments);
    
    // Modal close
    document.querySelector('.close')?.addEventListener('click', closeModal);
    window.addEventListener('click', function(e) {
        const modal = document.getElementById('appointmentModal');
        if (e.target === modal) {
            closeModal();
        }
    });

    // Don't prefill login fields for security
    const adminUserInput = document.getElementById('adminUsername');
    const adminPassInput = document.getElementById('adminPassword');
    if (adminUserInput) adminUserInput.value = '';
    if (adminPassInput) adminPassInput.value = '';

    // Save new admin creds (from admin settings)
    const saveBtn = document.getElementById('saveAdminCreds');
    if (saveBtn) {
        saveBtn.addEventListener('click', function () {
            handleAdminCredentialsUpdate();
        });
    }

    // Reset admin creds to default
    const resetBtn = document.getElementById('resetAdminCreds');
    if (resetBtn) {
        resetBtn.addEventListener('click', function () {
            handleAdminCredentialsReset();
        });
    }

    // Doctor management event listeners
    const addDoctorForm = document.getElementById('addDoctorForm');
    if (addDoctorForm) {
        addDoctorForm.addEventListener('submit', handleAddDoctor);
    }

    const editDoctorForm = document.getElementById('editDoctorForm');
    if (editDoctorForm) {
        editDoctorForm.addEventListener('submit', handleEditDoctor);
    }

    const departmentFilter = document.getElementById('departmentFilter');
    if (departmentFilter) {
        departmentFilter.addEventListener('change', filterDoctorsList);
    }

    // Edit doctor modal close
    const editDoctorModal = document.getElementById('editDoctorModal');
    if (editDoctorModal) {
        editDoctorModal.querySelector('.close').addEventListener('click', closeEditDoctorModal);
        editDoctorModal.addEventListener('click', function(e) {
            if (e.target === editDoctorModal) {
                closeEditDoctorModal();
            }
        });
    }

    // User auth events
    const userLoginForm = document.getElementById('userLoginForm');
    if (userLoginForm) {
        userLoginForm.addEventListener('submit', handleUserLogin);
    }

    const userRegisterForm = document.getElementById('userRegisterForm');
    if (userRegisterForm) {
        userRegisterForm.addEventListener('submit', handleUserRegister);
    }

    const userLogoutBtn = document.getElementById('userLogoutBtn');
    if (userLogoutBtn) {
        userLogoutBtn.addEventListener('click', handleUserLogout);
    }

    const changeUserPasswordBtn = document.getElementById('changeUserPasswordBtn');
    if (changeUserPasswordBtn) {
        changeUserPasswordBtn.addEventListener('click', handleUserChangePassword);
    }
}

function loadSampleData() {
    // Add sample appointments if none exist
    if (appointments.length === 0) {
        const sampleAppointments = [
            {
                id: 'APT001',
                patientName: 'John Doe',
                patientEmail: 'john.doe@email.com',
                patientPhone: '+91-9876543210',
                patientAge: 35,
                department: 'cardiology',
                doctor: 'Dr. Rajesh Kumar',
                doctorId: 'dr001',
                appointmentDate: '2025-09-10',
                appointmentTime: '10:00',
                symptoms: 'Chest pain and shortness of breath',
                status: 'confirmed',
                bookingDate: '2025-09-03',
                bookingTime: '14:30'
            },
            {
                id: 'APT002',
                patientName: 'Jane Smith',
                patientEmail: 'jane.smith@email.com',
                patientPhone: '+91-9876543211',
                patientAge: 28,
                department: 'dermatology',
                doctor: 'Dr. Neha Chopra',
                doctorId: 'dr013',
                appointmentDate: '2025-09-12',
                appointmentTime: '15:00',
                symptoms: 'Skin rash and irritation',
                status: 'pending',
                bookingDate: '2025-09-03',
                bookingTime: '15:45'
            }
        ];
        
        appointments = sampleAppointments;
        currentAppointmentId = 3;
        saveAppointments();
    }
}

function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Show target section
    document.getElementById(sectionId).classList.add('active');
    
    // Load data for specific sections
    if (sectionId === 'appointments') {
        loadAppointments();
    } else if (sectionId === 'admin') {
        updateAdminStats();
        if (isAdminLoggedIn) {
            loadAdminAppointments();
        }
    } else if (sectionId === 'user') {
        updateUserUI();
    }
}

function updateDoctorsList(department) {
    const doctorSelect = document.getElementById('doctor');
    doctorSelect.innerHTML = '<option value=\"\">Select Doctor</option>';
    
    if (department && doctors[department]) {
        doctors[department].forEach(doctor => {
            const option = document.createElement('option');
            option.value = doctor.name;
            option.setAttribute('data-doctor-id', doctor.id);
            option.textContent = `${doctor.name} - ${doctor.specialization}`;
            doctorSelect.appendChild(option);
        });
    }
}

function handleAppointmentSubmission(e) {
    e.preventDefault();

    // Require user login
    const user = getCurrentUser();
    if (!user) {
        showToast('Please login to book an appointment', 'warning');
        showSection('user');
        return;
    }
    const appointmentData = {
        id: `APT${String(currentAppointmentId).padStart(3, '0')}`,
        patientName: user.name,
        patientEmail: user.email,
        patientPhone: user.phone,
        patientAge: parseInt(user.age),
        department: document.getElementById('department').value,
        doctor: document.getElementById('doctor').value,
        doctorId: document.querySelector('#doctor option:checked')?.getAttribute('data-doctor-id') || '',
        appointmentDate: document.getElementById('appointmentDate').value,
        appointmentTime: document.getElementById('appointmentTime').value,
        symptoms: document.getElementById('symptoms').value,
        status: 'pending',
        bookingDate: new Date().toISOString().split('T')[0],
        bookingTime: new Date().toLocaleTimeString('en-IN', { 
            hour12: false, 
            hour: '2-digit', 
            minute: '2-digit' 
        })
    };
    
    // Validate appointment time
    if (!isAppointmentTimeAvailable(appointmentData.appointmentDate, appointmentData.appointmentTime, appointmentData.doctorId)) {
        showToast('This time slot is not available. Please choose a different time.', 'error');
        return;
    }
    
    appointments.push(appointmentData);
    currentAppointmentId++;
    
    saveAppointments();
    
    showToast(`Appointment booked successfully! Your appointment ID is ${appointmentData.id}`, 'success');
    
    // Reset form (except user prefilled fields)
    e.target.reset();
    document.getElementById('doctor').innerHTML = '<option value=\"\">Select Doctor</option>';
    prefillBookingForUser();
    
    // Show appointment details
    showAppointmentDetails(appointmentData);
}

function isAppointmentTimeAvailable(date, time, doctorId) {
    return !appointments.some(apt => 
        apt.appointmentDate === date && 
        apt.appointmentTime === time && 
        apt.doctorId === doctorId && 
        apt.status !== 'cancelled'
    );
}

function saveAppointments() {
    localStorage.setItem('appointments', JSON.stringify(appointments));
    localStorage.setItem('currentAppointmentId', currentAppointmentId.toString());
}

function loadAppointments() {
    const appointmentsList = document.getElementById('appointmentsList');
    if (!appointmentsList) return;

    const user = getCurrentUser();
    const listForUser = user ? appointments.filter(apt => apt.patientEmail === user.email) : [];

    if (!user) {
        appointmentsList.innerHTML = `
            <div class="no-appointments">
                <i class="fas fa-user-lock"></i>
                <h3>Please login to view your appointments</h3>
                <p>Go to the User section to login or create an account.</p>
                <button class="cta-button btn-sm" onclick="showSection('user')">
                    <i class="fas fa-user"></i>
                    Go to User Login
                </button>
            </div>
        `;
        return;
    }

    if (listForUser.length === 0) {
        appointmentsList.innerHTML = `
            <div class="no-appointments">
                <i class="fas fa-calendar-times"></i>
                <h3>No appointments found</h3>
                <p>You haven't booked any appointments yet.</p>
                <button class="cta-button" onclick="showSection('booking')">
                    <i class="fas fa-calendar-plus"></i>
                    Book Your First Appointment
                </button>
            </div>
        `;
        return;
    }

    appointmentsList.innerHTML = listForUser.map(apt => createAppointmentCard(apt)).join('');
}

function createAppointmentCard(appointment) {
    const departmentName = appointment.department.charAt(0).toUpperCase() + appointment.department.slice(1);
    const statusClass = `status-${appointment.status}`;
    
    return `
        <div class="appointment-card fade-in-up" data-appointment-id="${appointment.id}">
            <div class="appointment-header">
                <span class="appointment-id">${appointment.id}</span>
                <span class="appointment-status ${statusClass}">${appointment.status}</span>
            </div>
            <div class="appointment-details">
                <div class="detail-item">
                    <i class="fas fa-user"></i>
                    <span><strong>Patient:</strong> ${appointment.patientName}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-user-md"></i>
                    <span><strong>Doctor:</strong> ${appointment.doctor}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-hospital"></i>
                    <span><strong>Department:</strong> ${departmentName}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-calendar"></i>
                    <span><strong>Date:</strong> ${formatDate(appointment.appointmentDate)}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-clock"></i>
                    <span><strong>Time:</strong> ${formatTime(appointment.appointmentTime)}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-envelope"></i>
                    <span><strong>Email:</strong> ${appointment.patientEmail}</span>
                </div>
            </div>
            ${appointment.symptoms ? `
                <div class="appointment-symptoms">
                    <strong>Symptoms:</strong> ${appointment.symptoms}
                </div>
            ` : ''}
            <div class="appointment-actions" style="margin-top: 1rem; text-align: right;">
                <button class="action-btn btn-details" onclick="showAppointmentDetails(${JSON.stringify(appointment).replace(/\"/g, '&quot;')})">
                    <i class="fas fa-eye"></i> View Details
                </button>
                ${appointment.status === 'pending' ? `
                    <button class="action-btn btn-cancel" onclick="cancelAppointment('${appointment.id}')">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                ` : ''}
            </div>
        </div>
    `;
}

function filterAppointments() {
    const searchTerm = document.getElementById('searchAppointments').value.toLowerCase();
    const appointmentCards = document.querySelectorAll('#appointmentsList .appointment-card');
    
    appointmentCards.forEach(card => {
        const text = card.textContent.toLowerCase();
        card.style.display = text.includes(searchTerm) ? 'block' : 'none';
    });
}

// =====================
// User Auth Functions
// =====================

function getCurrentUser() {
    if (!currentUserEmail) return null;
    return users.find(u => u.email.toLowerCase() === currentUserEmail.toLowerCase()) || null;
}

function saveUsers() {
    localStorage.setItem('users', JSON.stringify(users));
}

function setCurrentUser(email) {
    currentUserEmail = email || '';
    if (email) {
        localStorage.setItem('currentUserEmail', email);
    } else {
        localStorage.removeItem('currentUserEmail');
    }
}

function updateUserUI() {
    const user = getCurrentUser();
    const authContainer = document.getElementById('userAuthContainer');
    const profileContainer = document.getElementById('userProfileContainer');
    const nameEl = document.getElementById('userDisplayName');
    const pName = document.getElementById('profileName');
    const pAge = document.getElementById('profileAge');
    const pEmail = document.getElementById('profileEmail');
    const pPhone = document.getElementById('profilePhone');

    if (user) {
        if (authContainer) authContainer.style.display = 'none';
        if (profileContainer) profileContainer.style.display = 'block';
        if (nameEl) nameEl.textContent = user.name;
        if (pName) pName.value = user.name;
        if (pAge) pAge.value = user.age;
        if (pEmail) pEmail.value = user.email;
        if (pPhone) pPhone.value = user.phone;
    } else {
        if (authContainer) authContainer.style.display = 'grid';
        if (profileContainer) profileContainer.style.display = 'none';
        document.getElementById('userLoginForm')?.reset();
        document.getElementById('userRegisterForm')?.reset();
    }

    prefillBookingForUser();
    loadAppointments();
}

function prefillBookingForUser() {
    const user = getCurrentUser();
    const nameInput = document.getElementById('patientName');
    const emailInput = document.getElementById('patientEmail');
    const phoneInput = document.getElementById('patientPhone');
    const ageInput = document.getElementById('patientAge');

    if (!nameInput || !emailInput || !phoneInput || !ageInput) return;

    if (user) {
        nameInput.value = user.name || '';
        emailInput.value = user.email || '';
        phoneInput.value = user.phone || '';
        ageInput.value = user.age || '';
        nameInput.disabled = true;
        emailInput.disabled = true;
        phoneInput.disabled = true;
        ageInput.disabled = true;
    } else {
        nameInput.disabled = false;
        emailInput.disabled = false;
        phoneInput.disabled = false;
        ageInput.disabled = false;
    }
}

function handleUserRegister(e) {
    e.preventDefault();
    const name = document.getElementById('registerName').value.trim();
    const age = document.getElementById('registerAge').value.trim();
    const email = document.getElementById('registerEmail').value.trim().toLowerCase();
    const phone = document.getElementById('registerPhone').value.trim();
    const password = document.getElementById('registerPassword').value;
    const password2 = document.getElementById('registerPassword2').value;

    if (!name || !age || !email || !phone || !password || !password2) {
        showToast('Please fill in all fields', 'warning');
        return;
    }
    if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'warning');
        return;
    }
    if (password !== password2) {
        showToast('Passwords do not match', 'error');
        return;
    }
    if (users.some(u => u.email.toLowerCase() === email)) {
        showToast('An account with this email already exists', 'error');
        return;
    }

    const newUser = { name, age: parseInt(age), email, phone, password };
    users.push(newUser);
    saveUsers();
    setCurrentUser(email);

    showToast('Account created and logged in', 'success');
    updateUserUI();
}

function handleUserLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginPassword').value;
    const user = users.find(u => u.email.toLowerCase() === email && u.password === password);
    if (!user) {
        showToast('Invalid email or password', 'error');
        return;
    }
    setCurrentUser(user.email);
    showToast('Logged in successfully', 'success');
    updateUserUI();
}

function handleUserLogout() {
    setCurrentUser('');
    showToast('Logged out', 'success');
    updateUserUI();
}

function handleUserChangePassword() {
    const user = getCurrentUser();
    if (!user) {
        showToast('Please login first', 'error');
        return;
    }
    const oldPass = document.getElementById('oldUserPassword').value;
    const newPass = document.getElementById('newUserPassword').value;
    const newPass2 = document.getElementById('newUserPassword2').value;
    if (!oldPass || !newPass || !newPass2) {
        showToast('Please fill in all fields', 'warning');
        return;
    }
    if (oldPass !== user.password) {
        showToast('Current password is incorrect', 'error');
        return;
    }
    if (newPass.length < 6) {
        showToast('New password must be at least 6 characters', 'warning');
        return;
    }
    if (newPass !== newPass2) {
        showToast('New passwords do not match', 'error');
        return;
    }
    user.password = newPass;
    saveUsers();
    document.getElementById('oldUserPassword').value = '';
    document.getElementById('newUserPassword').value = '';
    document.getElementById('newUserPassword2').value = '';
    showToast('Password updated successfully', 'success');
}

function cancelAppointment(appointmentId) {
    if (confirm('Are you sure you want to cancel this appointment?')) {
        const appointment = appointments.find(apt => apt.id === appointmentId);
        if (appointment) {
            appointment.status = 'cancelled';
            saveAppointments();
            loadAppointments();
            updateAdminStats();
            showToast('Appointment cancelled successfully', 'success');
        }
    }
}

// Admin Functions
function handleAdminLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('adminUsername').value;
    const password = document.getElementById('adminPassword').value;
    
    // Use stored credentials for login
    const storedAdmin = getStoredAdmin();
    if (username === storedAdmin.username && password === storedAdmin.password) {
        isAdminLoggedIn = true;
        document.getElementById('adminLogin').style.display = 'none';
        document.getElementById('adminDashboard').style.display = 'block';
        
        // Show admin settings and doctor management
        const adminSettings = document.querySelector('.admin-settings');
        if (adminSettings) {
            adminSettings.style.display = 'block';
        }
        
        const doctorManagement = document.querySelector('.doctor-management');
        if (doctorManagement) {
            doctorManagement.style.display = 'block';
            loadDoctorsList();
        }
        
        loadAdminAppointments();
        showToast('Admin login successful', 'success');
    } else {
        showToast('Invalid credentials', 'error');
    }
}

function handleAdminLogout() {
    isAdminLoggedIn = false;
    document.getElementById('adminLogin').style.display = 'block';
    document.getElementById('adminDashboard').style.display = 'none';
    
    // Hide admin settings and doctor management
    const adminSettings = document.querySelector('.admin-settings');
    if (adminSettings) {
        adminSettings.style.display = 'none';
    }
    
    const doctorManagement = document.querySelector('.doctor-management');
    if (doctorManagement) {
        doctorManagement.style.display = 'none';
    }
    
    // Clear admin settings form
    clearAdminSettingsForm();
    
    // Clear login fields for security
    document.getElementById('adminUsername').value = '';
    document.getElementById('adminPassword').value = '';
    
    showToast('Logged out successfully', 'success');
}

function handleAdminCredentialsUpdate() {
    // Only allow if admin is logged in
    if (!isAdminLoggedIn) {
        showToast('Please login as admin first', 'error');
        return;
    }

    const currentPassword = document.getElementById('currentPassword')?.value || '';
    const newUsername = document.getElementById('newAdminUsername')?.value?.trim() || '';
    const newPassword = document.getElementById('newAdminPassword')?.value || '';
    const confirmPassword = document.getElementById('confirmPassword')?.value || '';

    // Validate all fields are filled
    if (!currentPassword || !newUsername || !newPassword || !confirmPassword) {
        showToast('Please fill in all fields', 'warning');
        return;
    }

    // Verify current password
    const storedAdmin = getStoredAdmin();
    if (currentPassword !== storedAdmin.password) {
        showToast('Current password is incorrect', 'error');
        return;
    }

    // Validate new password confirmation
    if (newPassword !== confirmPassword) {
        showToast('New password and confirmation do not match', 'error');
        return;
    }

    // Validate password strength (minimum 6 characters)
    if (newPassword.length < 6) {
        showToast('New password must be at least 6 characters long', 'warning');
        return;
    }

    // Validate username (minimum 3 characters, no spaces)
    if (newUsername.length < 3) {
        showToast('Username must be at least 3 characters long', 'warning');
        return;
    }

    if (newUsername.includes(' ')) {
        showToast('Username cannot contain spaces', 'warning');
        return;
    }

    // Confirm the change
    if (!confirm(`Are you sure you want to update admin credentials?\nNew Username: ${newUsername}`)) {
        return;
    }

    // Update credentials
    setStoredAdmin({ username: newUsername, password: newPassword });
    
    // Don't update login form fields for security - user will need to re-enter credentials

    // Clear the settings form
    clearAdminSettingsForm();

    showToast('Admin credentials updated successfully', 'success');
}

function handleAdminCredentialsReset() {
    // Only allow if admin is logged in
    if (!isAdminLoggedIn) {
        showToast('Please login as admin first', 'error');
        return;
    }

    if (!confirm('Are you sure you want to reset admin credentials to default?\nUsername: admin\nPassword: admin123')) {
        return;
    }

    // Reset to default
    setStoredAdmin(DEFAULT_ADMIN);
    
    // Don't update login form fields for security - user will need to re-enter credentials

    // Clear the settings form
    clearAdminSettingsForm();

    showToast('Admin credentials reset to default', 'success');
}

function clearAdminSettingsForm() {
    const fields = ['currentPassword', 'newAdminUsername', 'newAdminPassword', 'confirmPassword'];
    fields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) field.value = '';
    });
}

// Doctor Management Functions
function saveDoctors() {
    localStorage.setItem('doctors', JSON.stringify(doctors));
    localStorage.setItem('nextDoctorId', nextDoctorId.toString());
}

function generateDoctorId() {
    return `dr${String(nextDoctorId++).padStart(3, '0')}`;
}

function handleAddDoctor(e) {
    e.preventDefault();
    
    if (!isAdminLoggedIn) {
        showToast('Please login as admin first', 'error');
        return;
    }

    const name = document.getElementById('doctorName').value.trim();
    const department = document.getElementById('doctorDepartment').value;
    const specialization = document.getElementById('doctorSpecialization').value.trim();

    if (!name || !department || !specialization) {
        showToast('Please fill in all fields', 'warning');
        return;
    }

    // Check if doctor already exists
    const existingDoctor = doctors[department]?.find(doc => 
        doc.name.toLowerCase() === name.toLowerCase()
    );

    if (existingDoctor) {
        showToast('A doctor with this name already exists in this department', 'warning');
        return;
    }

    const newDoctor = {
        id: generateDoctorId(),
        name: name,
        specialization: specialization
    };

    if (!doctors[department]) {
        doctors[department] = [];
    }

    doctors[department].push(newDoctor);
    saveDoctors();

    // Clear form
    document.getElementById('addDoctorForm').reset();

    // Refresh doctors list
    loadDoctorsList();

    showToast(`Dr. ${name} added successfully to ${department}`, 'success');
}

function loadDoctorsList() {
    const doctorsList = document.getElementById('doctorsList');
    if (!doctorsList) return;

    const filterDepartment = document.getElementById('departmentFilter')?.value || '';
    let allDoctors = [];

    // Collect all doctors
    Object.keys(doctors).forEach(department => {
        if (!filterDepartment || department === filterDepartment) {
            doctors[department].forEach(doctor => {
                allDoctors.push({
                    ...doctor,
                    department: department
                });
            });
        }
    });

    if (allDoctors.length === 0) {
        doctorsList.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: #b8bcc8;">
                <i class="fas fa-user-md" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                <p>No doctors found</p>
            </div>
        `;
        return;
    }

    doctorsList.innerHTML = allDoctors.map(doctor => createDoctorCard(doctor)).join('');
}

function createDoctorCard(doctor) {
    return `
        <div class="doctor-card">
            <div class="doctor-card-header">
                <div class="doctor-info">
                    <h5>${doctor.name}</h5>
                    <div class="department">${doctor.department.charAt(0).toUpperCase() + doctor.department.slice(1)}</div>
                    <div class="specialization">${doctor.specialization}</div>
                </div>
                <div class="doctor-actions">
                    <button class="action-btn btn-edit" onclick="editDoctor('${doctor.id}', '${doctor.department}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn btn-delete" onclick="deleteDoctor('${doctor.id}', '${doctor.department}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

function filterDoctorsList() {
    loadDoctorsList();
}

let currentEditingDoctor = null;

function editDoctor(doctorId, department) {
    if (!isAdminLoggedIn) {
        showToast('Please login as admin first', 'error');
        return;
    }

    const doctor = doctors[department]?.find(doc => doc.id === doctorId);
    if (!doctor) {
        showToast('Doctor not found', 'error');
        return;
    }

    currentEditingDoctor = { id: doctorId, department: department };

    // Populate edit form
    document.getElementById('editDoctorName').value = doctor.name;
    document.getElementById('editDoctorDepartment').value = department;
    document.getElementById('editDoctorSpecialization').value = doctor.specialization;

    // Show modal
    document.getElementById('editDoctorModal').style.display = 'block';
}

function handleEditDoctor(e) {
    e.preventDefault();

    if (!currentEditingDoctor) return;

    const name = document.getElementById('editDoctorName').value.trim();
    const newDepartment = document.getElementById('editDoctorDepartment').value;
    const specialization = document.getElementById('editDoctorSpecialization').value.trim();

    if (!name || !newDepartment || !specialization) {
        showToast('Please fill in all fields', 'warning');
        return;
    }

    const { id, department: oldDepartment } = currentEditingDoctor;

    // Find the doctor
    const doctorIndex = doctors[oldDepartment]?.findIndex(doc => doc.id === id);
    if (doctorIndex === -1) {
        showToast('Doctor not found', 'error');
        return;
    }

    const doctor = doctors[oldDepartment][doctorIndex];

    // Check if moving to different department and name conflict
    if (newDepartment !== oldDepartment) {
        const existingDoctor = doctors[newDepartment]?.find(doc => 
            doc.name.toLowerCase() === name.toLowerCase() && doc.id !== id
        );
        if (existingDoctor) {
            showToast('A doctor with this name already exists in the target department', 'warning');
            return;
        }
    } else {
        // Same department, check name conflict
        const existingDoctor = doctors[oldDepartment]?.find(doc => 
            doc.name.toLowerCase() === name.toLowerCase() && doc.id !== id
        );
        if (existingDoctor) {
            showToast('A doctor with this name already exists in this department', 'warning');
            return;
        }
    }

    // Update doctor
    doctor.name = name;
    doctor.specialization = specialization;

    // If department changed, move doctor
    if (newDepartment !== oldDepartment) {
        // Remove from old department
        doctors[oldDepartment].splice(doctorIndex, 1);
        
        // Add to new department
        if (!doctors[newDepartment]) {
            doctors[newDepartment] = [];
        }
        doctors[newDepartment].push(doctor);
    }

    saveDoctors();
    closeEditDoctorModal();
    loadDoctorsList();

    showToast(`Dr. ${name} updated successfully`, 'success');
}

function closeEditDoctorModal() {
    document.getElementById('editDoctorModal').style.display = 'none';
    currentEditingDoctor = null;
}

function deleteDoctor(doctorId, department) {
    if (!isAdminLoggedIn) {
        showToast('Please login as admin first', 'error');
        return;
    }

    const doctor = doctors[department]?.find(doc => doc.id === doctorId);
    if (!doctor) {
        showToast('Doctor not found', 'error');
        return;
    }

    // Check if doctor has any appointments
    const hasAppointments = appointments.some(apt => apt.doctorId === doctorId);
    
    let confirmMessage = `Are you sure you want to delete Dr. ${doctor.name}?`;
    if (hasAppointments) {
        confirmMessage += '\n\nWarning: This doctor has existing appointments. Deleting will affect those appointments.';
    }

    if (!confirm(confirmMessage)) {
        return;
    }

    // Remove doctor
    const doctorIndex = doctors[department].findIndex(doc => doc.id === doctorId);
    if (doctorIndex !== -1) {
        doctors[department].splice(doctorIndex, 1);
        saveDoctors();
        loadDoctorsList();
        showToast(`Dr. ${doctor.name} deleted successfully`, 'success');
    }
}

function updateAdminStats() {
    const totalElement = document.getElementById('totalAppointments');
    const pendingElement = document.getElementById('pendingAppointments');
    const confirmedElement = document.getElementById('confirmedAppointments');
    const cancelledElement = document.getElementById('cancelledAppointments');
    
    if (totalElement) totalElement.textContent = appointments.length;
    if (pendingElement) pendingElement.textContent = appointments.filter(apt => apt.status === 'pending').length;
    if (confirmedElement) confirmedElement.textContent = appointments.filter(apt => apt.status === 'confirmed').length;
    if (cancelledElement) cancelledElement.textContent = appointments.filter(apt => apt.status === 'cancelled').length;
}

function loadAdminAppointments() {
    const adminList = document.getElementById('adminAppointmentsList');
    if (!adminList) return;
    
    if (appointments.length === 0) {
        adminList.innerHTML = `
            <div class="no-appointments">
                <i class="fas fa-calendar-times"></i>
                <h3>No appointments found</h3>
                <p>No appointments have been booked yet.</p>
            </div>
        `;
        return;
    }
    
    adminList.innerHTML = appointments
        .sort((a, b) => new Date(b.bookingDate + ' ' + b.bookingTime) - new Date(a.bookingDate + ' ' + a.bookingTime))
        .map(apt => createAdminAppointmentCard(apt))
        .join('');
}

function createAdminAppointmentCard(appointment) {
    const departmentName = appointment.department.charAt(0).toUpperCase() + appointment.department.slice(1);
    const statusClass = `status-${appointment.status}`;
    
    return `
        <div class="appointment-card fade-in-up" data-appointment-id="${appointment.id}">
            <div class="appointment-header">
                <span class="appointment-id">${appointment.id}</span>
                <span class="appointment-status ${statusClass}">${appointment.status}</span>
            </div>
            <div class="appointment-details">
                <div class="detail-item">
                    <i class="fas fa-user"></i>
                    <span><strong>Patient:</strong> ${appointment.patientName} (Age: ${appointment.patientAge})</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-user-md"></i>
                    <span><strong>Doctor:</strong> ${appointment.doctor}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-hospital"></i>
                    <span><strong>Department:</strong> ${departmentName}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-calendar"></i>
                    <span><strong>Date:</strong> ${formatDate(appointment.appointmentDate)}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-clock"></i>
                    <span><strong>Time:</strong> ${formatTime(appointment.appointmentTime)}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-phone"></i>
                    <span><strong>Phone:</strong> ${appointment.patientPhone}</span>
                </div>
            </div>
            ${appointment.symptoms ? `
                <div class="appointment-symptoms">
                    <strong>Symptoms:</strong> ${appointment.symptoms}
                </div>
            ` : ''}
            <div class="admin-actions">
                ${appointment.status === 'pending' ? `
                    <button class="action-btn btn-confirm" onclick="updateAppointmentStatus('${appointment.id}', 'confirmed')">
                        <i class="fas fa-check"></i> Confirm
                    </button>
                    <button class="action-btn btn-cancel" onclick="updateAppointmentStatus('${appointment.id}', 'cancelled')">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                ` : ''}
                ${appointment.status === 'confirmed' ? `
                    <button class="action-btn btn-complete" onclick="updateAppointmentStatus('${appointment.id}', 'completed')">
                        <i class="fas fa-check-circle"></i> Mark Complete
                    </button>
                ` : ''}
                <button class="action-btn" onclick="showAppointmentDetails(${JSON.stringify(appointment).replace(/\"/g, '&quot;')})" style="background: #667eea; color: white;">
                    <i class="fas fa-eye"></i> Details
                </button>
            </div>
        </div>
    `;
}

function updateAppointmentStatus(appointmentId, newStatus) {
    const appointment = appointments.find(apt => apt.id === appointmentId);
    if (appointment) {
        appointment.status = newStatus;
        saveAppointments();
        loadAdminAppointments();
        updateAdminStats();
        
        const statusMessages = {
            confirmed: 'Appointment confirmed successfully',
            cancelled: 'Appointment cancelled',
            completed: 'Appointment marked as completed'
        };
        
        showToast(statusMessages[newStatus] || 'Status updated', 'success');
    }
}

function filterAdminAppointments() {
    const searchTerm = document.getElementById('adminSearch')?.value.toLowerCase() || '';
    const statusFilter = document.getElementById('statusFilter')?.value || '';
    const dateFilter = document.getElementById('dateFilter')?.value || '';
    
    const appointmentCards = document.querySelectorAll('#adminAppointmentsList .appointment-card');
    
    appointmentCards.forEach(card => {
        const appointmentId = card.getAttribute('data-appointment-id');
        const appointment = appointments.find(apt => apt.id === appointmentId);
        
        let show = true;
        
        // Text search
        if (searchTerm) {
            const text = card.textContent.toLowerCase();
            show = show && text.includes(searchTerm);
        }
        
        // Status filter
        if (statusFilter && appointment) {
            show = show && appointment.status === statusFilter;
        }
        
        // Date filter
        if (dateFilter && appointment) {
            show = show && appointment.appointmentDate === dateFilter;
        }
        
        card.style.display = show ? 'block' : 'none';
    });
}

// Modal Functions
function showAppointmentDetails(appointment) {
    const modal = document.getElementById('appointmentModal');
    const modalContent = document.getElementById('modalContent');
    
    const departmentName = appointment.department.charAt(0).toUpperCase() + appointment.department.slice(1);
    const statusClass = `status-${appointment.status}`;
    
    modalContent.innerHTML = `
        <h2><i class="fas fa-file-medical"></i> Appointment Details</h2>
        <div class="appointment-detail-modal">
            <div class="modal-header">
                <span class="appointment-id">${appointment.id}</span>
                <span class="appointment-status ${statusClass}">${appointment.status}</span>
            </div>
            
            <div class="detail-section">
                <h3><i class="fas fa-user"></i> Patient Information</h3>
                <div class="detail-grid">
                    <div><strong>Name:</strong> ${appointment.patientName}</div>
                    <div><strong>Age:</strong> ${appointment.patientAge} years</div>
                    <div><strong>Email:</strong> ${appointment.patientEmail}</div>
                    <div><strong>Phone:</strong> ${appointment.patientPhone}</div>
                </div>
            </div>
            
            <div class="detail-section">
                <h3><i class="fas fa-stethoscope"></i> Appointment Information</h3>
                <div class="detail-grid">
                    <div><strong>Department:</strong> ${departmentName}</div>
                    <div><strong>Doctor:</strong> ${appointment.doctor}</div>
                    <div><strong>Date:</strong> ${formatDate(appointment.appointmentDate)}</div>
                    <div><strong>Time:</strong> ${formatTime(appointment.appointmentTime)}</div>
                </div>
            </div>
            
            ${appointment.symptoms ? `
                <div class="detail-section">
                    <h3><i class="fas fa-notes-medical"></i> Symptoms/Reason</h3>
                    <p>${appointment.symptoms}</p>
                </div>
            ` : ''}
            
            <div class="detail-section">
                <h3><i class="fas fa-calendar-plus"></i> Booking Information</h3>
                <div class="detail-grid">
                    <div><strong>Booked on:</strong> ${formatDate(appointment.bookingDate)}</div>
                    <div><strong>Booked at:</strong> ${appointment.bookingTime}</div>
                </div>
            </div>
        </div>
    `;
    
    modal.style.display = 'block';
}

function closeModal() {
    document.getElementById('appointmentModal').style.display = 'none';
}

// Utility Functions
function formatDate(dateString) {
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    return new Date(dateString).toLocaleDateString('en-IN', options);
}

function formatTime(timeString) {
    const [hours, minutes] = timeString.split(':');
    const hour12 = hours % 12 || 12;
    const ampm = hours < 12 ? 'AM' : 'PM';
    return `${hour12}:${minutes} ${ampm}`;
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <div style="display: flex; align-items: center; gap: 0.5rem;">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    document.getElementById('toastContainer').appendChild(toast);
    
    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 100);
    
    // Remove after 4 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Additional CSS for modal details (added dynamically)
const additionalStyles = document.createElement('style');
additionalStyles.textContent = `
    .no-appointments {
        text-align: center;
        padding: 4rem 2rem;
        color: white;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 20px;
        backdrop-filter: blur(10px);
    }
    
    .no-appointments i {
        font-size: 4rem;
        margin-bottom: 1rem;
        opacity: 0.5;
    }
    
    .no-appointments h3 {
        font-size: 1.5rem;
        margin-bottom: 1rem;
    }
    
    .appointment-detail-modal .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 2rem;
        padding-bottom: 1rem;
        border-bottom: 2px solid #f0f0f0;
    }
    
    .detail-section {
        margin-bottom: 2rem;
    }
    
    .detail-section h3 {
        color: #333;
        margin-bottom: 1rem;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 1.1rem;
    }
    
    .detail-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 1rem;
        background: #f8f9fa;
        padding: 1rem;
        border-radius: 8px;
    }
    
    .detail-grid div {
        padding: 0.5rem 0;
    }
    
    .appointment-symptoms {
        background: #f8f9fa;
        padding: 1rem;
        border-radius: 8px;
        margin-top: 1rem;
        color: #555;
    }
    
    .btn-details {
        background: #17a2b8;
        color: white;
    }
    
    .appointment-actions {
        display: flex;
        gap: 0.5rem;
        flex-wrap: wrap;
    }
    
    @media (max-width: 480px) {
        .detail-grid {
            grid-template-columns: 1fr;
        }
        
        .appointment-actions {
            justify-content: center;
        }
        
        .action-btn {
            flex: 1;
            min-width: 120px;
        }
    }
`;

document.head.appendChild(additionalStyles);

// Export functions for global access
window.showSection = showSection;
window.showAppointmentDetails = showAppointmentDetails;
window.cancelAppointment = cancelAppointment;
window.updateAppointmentStatus = updateAppointmentStatus;
