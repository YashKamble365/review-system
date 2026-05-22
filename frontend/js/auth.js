/**
 * Universal script for all auth forms.
 * Handles password visibility, file upload display, and form submissions.
 */
document.addEventListener('DOMContentLoaded', function() {
    
    // --- Password Visibility Toggle ---
    const toggleButtons = document.querySelectorAll('.password-toggle');
    toggleButtons.forEach(button => {
        button.addEventListener('click', function() {
            const passwordWrapper = this.closest('.password-wrapper');
            const passwordInput = passwordWrapper.querySelector('input');
            const toggleIcon = this.querySelector('i');

            if (passwordInput && toggleIcon) {
                if (passwordInput.type === 'password') {
                    passwordInput.type = 'text';
                    toggleIcon.classList.remove('fa-eye');
                    toggleIcon.classList.add('fa-eye-slash');
                } else {
                    passwordInput.type = 'password';
                    toggleIcon.classList.remove('fa-eye-slash');
                    toggleIcon.classList.add('fa-eye');
                }
            }
        });
    });

    // --- Custom File Upload for Institute Logo ---
    const logoUploadInput = document.getElementById('logo-upload');
    const fileNameDisplay = document.getElementById('file-name-display');
    if (logoUploadInput && fileNameDisplay) {
        logoUploadInput.addEventListener('change', function() {
            if (this.files && this.files.length > 0) {
                fileNameDisplay.textContent = this.files[0].name;
            } else {
                fileNameDisplay.textContent = 'Upload Logo Image';
            }
        });
    }
    
    // --- Institute Registration Form Submission ---
    const instituteRegisterForm = document.getElementById('institute-register-form');
    if (instituteRegisterForm) {
        instituteRegisterForm.addEventListener('submit', async function(e) {
            e.preventDefault(); 

            const instituteData = {
                instituteName: document.getElementById('institute-name').value,
                location: document.getElementById('location').value,
                website: document.getElementById('website').value,
                description: document.getElementById('description').value,
                adminName: document.getElementById('admin-name').value,
                email: document.getElementById('email').value,
                password: document.getElementById('password').value
            };

            try {
                const response = await fetch('http://localhost:5005/api/institutes/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(instituteData)
                });
                const result = await response.json();

                if (response.ok) {
                    alert('Registration successful! Your institute is pending approval.');
                    instituteRegisterForm.reset();
                } else {
                    alert(`Error: ${result.message}`);
                }
            } catch (error) {
                console.error('Fetch Error:', error);
                alert('An error occurred. Please check the console for details.');
            }
        });
    }

    // --- Student Registration Page Logic ---
    if (document.body.classList.contains('student-auth-page')) {
        const instituteSelect = document.getElementById('institute');
        const departmentSelect = document.getElementById('department');
        const studentRegisterForm = document.getElementById('student-register-form');

        async function populateInstitutes() {
            try {
                const response = await fetch('http://localhost:5005/api/institutes');
                if (!response.ok) throw new Error('Network response was not ok');
                
                const institutes = await response.json();
                instituteSelect.innerHTML = '<option value="" disabled selected></option>'; 
                
                institutes.forEach(institute => {
                    const option = document.createElement('option');
                    option.value = institute._id;
                    option.textContent = institute.name;
                    instituteSelect.appendChild(option);
                });
            } catch (error) {
                console.error('Failed to fetch institutes:', error);
            }
        }

        async function populateDepartments() {
            const instituteId = instituteSelect.value;
            departmentSelect.innerHTML = '<option value="" disabled selected></option>';
            departmentSelect.disabled = true;

            if (!instituteId) return;

            try {
                const response = await fetch(`http://localhost:5005/api/institutes/${instituteId}/departments`);
                if (!response.ok) throw new Error('Failed to fetch departments');

                const departments = await response.json();
                
                if (departments.length > 0) {
                    departments.forEach(dept => {
                        departmentSelect.innerHTML += `<option value="${dept.name}">${dept.name}</option>`;
                    });
                    departmentSelect.disabled = false;
                } else {
                    departmentSelect.innerHTML = '<option value="" disabled selected>No departments found</option>';
                }
            } catch (error) {
                console.error('Error fetching departments:', error);
                departmentSelect.innerHTML = '<option value="" disabled selected>Could not load data</option>';
            }
        }

        instituteSelect.addEventListener('change', populateDepartments);

        populateInstitutes();

        if (studentRegisterForm) {
            studentRegisterForm.addEventListener('submit', async function(e) {
                e.preventDefault();
                // === UPDATED THIS OBJECT ===
                const studentData = {
                    name: document.getElementById('full-name').value,
                    email: document.getElementById('email').value,
                    instituteId: document.getElementById('institute').value,
                    department: document.getElementById('department').value,
                    year: document.getElementById('year').value,
                    semester: document.getElementById('semester').value, // Added this line
                    password: document.getElementById('password').value
                };

                try {
                    const response = await fetch('http://localhost:5005/api/students/register', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(studentData)
                    });
                    const result = await response.json();

                    if (response.ok) {
                        alert('Registration successful! You can now log in.');
                        studentRegisterForm.reset();
                    } else {
                        alert(`Error: ${result.message}`);
                    }
                } catch (error) {
                    console.error('Fetch Error:', error);
                    alert('An error occurred. Please check the console for details.');
                }
            });
        }
    }

    // --- Login Form Submission ---
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            // Detailed logging for debugging
            console.log('🔐 LOGIN ATTEMPT STARTED');
            console.log('📧 Email:', email);
            console.log('🔑 Password length:', password.length);
            console.log('🌐 Current URL:', window.location.href);
            console.log('📝 Form data being sent:', { email, password: '[HIDDEN]' });

            try {
                console.log('📡 Making fetch request to /api/auth/login...');
                const response = await fetch('http://localhost:5005/api/auth/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ email, password })
                });

                console.log('📊 Response status:', response.status);
                console.log('📊 Response status text:', response.statusText);
                console.log('📊 Response headers:', Object.fromEntries(response.headers.entries()));

                const result = await response.json();
                console.log('📦 Response data:', result);

                if (response.ok) {
                    console.log('✅ Login successful!');
                    console.log('👤 User data:', result.user);
                    console.log('🔑 Token received:', result.token ? 'YES' : 'NO');

                    localStorage.setItem('token', result.token);
                    localStorage.setItem('user', JSON.stringify(result.user));

                    console.log('💾 Data saved to localStorage');
                    console.log('🔀 Redirecting based on role:', result.user.role);

                    switch (result.user.role) {
                        case 'student':
                            console.log('🎓 Redirecting to student dashboard');
                            window.location.href = 'student-dashboard.html';
                            break;
                        case 'institute_admin':
                            console.log('🏫 Redirecting to institute admin dashboard');
                            window.location.href = 'institute-admin-dashboard.html';
                            break;
                        case 'super_admin':
                            console.log('⚡ Redirecting to super admin dashboard');
                            window.location.href = 'superadmin-dashboard.html';
                            break;
                        default:
                            console.log('🏠 Redirecting to home page');
                            window.location.href = 'index.html';
                    }
                } else {
                    console.error('❌ Login failed with status:', response.status);
                    console.error('❌ Error message:', result.message);
                    alert(`Login failed: ${result.message}`);
                }
            } catch (error) {
                console.error('💥 LOGIN ERROR OCCURRED:');
                console.error('🔥 Error name:', error.name);
                console.error('🔥 Error message:', error.message);
                console.error('🔥 Error stack:', error.stack);
                console.error('🌐 Is server running?', 'Check if backend server is accessible');
                alert('An error occurred during login. Please check the console for details.');
            }
        });
    }
});
