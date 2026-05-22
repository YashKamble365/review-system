document.addEventListener('DOMContentLoaded', function() {
    // --- SHARED LOGIC ---
    const navLinks = document.querySelectorAll('.nav-link');
    const pages = document.querySelectorAll('.page');
    const API_BASE_URL = 'http://localhost:5005/api';
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));

    function showPage(pageId) {
        pages.forEach(page => page.classList.remove('active'));
        const targetPage = document.getElementById(pageId);
        if (targetPage) {
            targetPage.classList.add('active');
        }
    }

    // --- SHARED API CALL FUNCTION ---
    async function apiCall(endpoint, method = 'GET', body = null) {
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
                'x-auth-token': token
            }
        };
        if (body) {
            options.body = JSON.stringify(body);
        }
        const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
        if (!response.ok) {
            const result = await response.json();
            throw new Error(result.message || 'An API error occurred');
        }
        return response.json();
    }

    // --- INSTITUTE ADMIN DASHBOARD SPECIFIC LOGIC ---
    if (document.body.classList.contains('institute-admin-dashboard-page')) {

        if (!token || !user || user.role !== 'institute_admin') {
            // window.location.href = 'login.html';
            // return;
        }

        if(user) {
            console.log('👤 Currently logged in admin:', user);
            console.log('🏫 Admin institute_id:', user.institute_id);
            document.querySelector('.user-info h4').textContent = user.name;
            document.querySelector('.user-avatar').textContent = user.name.charAt(0).toUpperCase();
        }

        const departmentModal = document.getElementById('department-modal');
        const facultyModal = document.getElementById('faculty-modal');
        const departmentForm = document.getElementById('department-form');
        const facultyForm = document.getElementById('faculty-form');
        
        let editingDepartmentId = null;
        let editingFacultyId = null;

        function openModal(modal) { if (modal) modal.classList.add('active'); }
        function closeModal(modal) { if (modal) modal.classList.remove('active'); }

        document.querySelectorAll('.close-modal').forEach(button => {
            button.addEventListener('click', () => closeModal(button.closest('.modal-overlay')));
        });

        async function apiCall(endpoint, method = 'GET', body = null) {
            const options = {
                method,
                headers: { 'x-auth-token': token }
            };
            if (body) {
                options.headers['Content-Type'] = 'application/json';
                options.body = JSON.stringify(body);
            }
            const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
            if (!response.ok) {
                const result = await response.json();
                throw new Error(result.message || 'An API error occurred');
            }
            return response.json();
        }

        // --- Data Fetching and Rendering ---
        
        async function fetchInstituteStats(department = 'all') {
            try {
                const stats = await apiCall(`/admin/stats?department=${encodeURIComponent(department)}`);
                document.querySelector('#dashboard .stat-card:nth-child(1) .stat-card-value').textContent = stats.totalReviews || 0;
                document.querySelector('#dashboard .stat-card:nth-child(2) .stat-card-value').textContent = `${(stats.averageRating || 0).toFixed(1)} / 5`;
                document.querySelector('#dashboard .stat-card:nth-child(3) .stat-card-value').textContent = stats.totalDepartments || 0;
                document.querySelector('#dashboard .stat-card:nth-child(4) .stat-card-value').textContent = stats.totalFaculty || 0;
            } catch (error) {
                console.error("Error fetching institute stats:", error);
            }
        }
        
        async function populateDepartmentFilters() {
            try {
                const departments = await apiCall('/admin/departments');
                const filters = [document.getElementById('department-filter-dash'), document.getElementById('department-filter-analytics')];
                filters.forEach(filter => {
                    if (filter) {
                        filter.innerHTML = '<option value="all">Entire Institute</option>';
                        departments.forEach(dept => {
                            filter.innerHTML += `<option value="${dept.name}">${dept.name}</option>`;
                        });
                    }
                });
            } catch (error) {
                console.error("Error populating filters:", error);
            }
        }

        async function fetchAndRenderDepartments() {
            const departmentsTbody = document.getElementById('departments-tbody');
            if (!departmentsTbody) return;

            try {
                const departments = await apiCall('/admin/departments');
                departmentsTbody.innerHTML = ''; 
                if (departments.length === 0) {
                    departmentsTbody.innerHTML = '<tr><td colspan="2" style="text-align: center;">No departments added yet.</td></tr>';
                } else {
                    departments.forEach(dept => {
                        const row = document.createElement('tr');
                        row.dataset.id = dept._id;
                        row.innerHTML = `
                            <td>${dept.name}</td>
                            <td class="action-buttons">
                                <button class="btn btn-secondary btn-sm edit-btn"><i class="fas fa-pencil-alt"></i> Edit</button>
                                <button class="btn btn-danger btn-sm delete-btn"><i class="fas fa-trash"></i> Delete</button>
                            </td>
                        `;
                        departmentsTbody.appendChild(row);
                    });
                }
            } catch (error) {
                console.error("Error fetching departments:", error);
                departmentsTbody.innerHTML = `<tr><td colspan="2" style="text-align: center;">Failed to load data: ${error.message}</td></tr>`;
            }
        }

        async function fetchAndRenderFaculty() {
            const facultyTbody = document.getElementById('faculty-tbody');
            if (!facultyTbody) return;

            try {
                const faculty = await apiCall('/admin/faculty');
                facultyTbody.innerHTML = '';
                if (faculty.length === 0) {
                    facultyTbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No faculty added yet.</td></tr>';
                } else {
                    faculty.forEach(fac => {
                        const row = document.createElement('tr');
                        row.dataset.id = fac._id;
                        row.innerHTML = `
                            <td>${fac.name}</td>
                            <td>${fac.department}</td>
                            <td>${fac.subject}</td>
                            <td>${fac.year}</td>
                            <td>${fac.semester}</td>
                            <td class="action-buttons">
                                <button class="btn btn-secondary btn-sm edit-btn"><i class="fas fa-pencil-alt"></i> Edit</button>
                                <button class="btn btn-danger btn-sm delete-btn"><i class="fas fa-trash"></i> Delete</button>
                            </td>
                        `;
                        facultyTbody.appendChild(row);
                    });
                }
            } catch (error) {
                console.error("Error fetching faculty:", error);
                facultyTbody.innerHTML = `<tr><td colspan="6" style="text-align: center;">Failed to load data: ${error.message}</td></tr>`;
            }
        }

        async function fetchAndRenderStudents() {
            const studentsTbody = document.getElementById('students-tbody');
            if (!studentsTbody) return;

            try {
                const students = await apiCall('/admin/students');
                studentsTbody.innerHTML = '';
                if (students.length === 0) {
                    studentsTbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No students have registered yet.</td></tr>';
                } else {
                    students.forEach(student => {
                        const row = document.createElement('tr');
                        row.dataset.id = student._id;
                        const statusBadge = student.isVerified 
                            ? `<span class="badge success">Verified</span>`
                            : `<span class="badge warning">Pending</span>`;

                        row.innerHTML = `
                            <td>${student.name}</td>
                            <td>${student.email}</td>
                            <td>${student.department}</td>
                            <td>${student.year}</td>
                            <td>${statusBadge}</td>
                            <td class="action-buttons">
                                ${!student.isVerified ? `<button class="btn btn-success btn-sm approve-btn"><i class="fas fa-check"></i> Approve</button>` : ''}
                                <button class="btn btn-danger btn-sm delete-btn"><i class="fas fa-trash"></i> Delete</button>
                            </td>
                        `;
                        studentsTbody.appendChild(row);
                    });
                }
            } catch (error) {
                console.error("Error fetching students:", error);
                studentsTbody.innerHTML = `<tr><td colspan="6" style="text-align: center;">Failed to load student data: ${error.message}</td></tr>`;
            }
        }

        // --- Analytics Chart Rendering ---
        let ratingsDistributionChart, reviewsByCategoryChart;

        function renderRatingsDistributionChart(data) {
            const ctx = document.getElementById('ratingsDistributionChart')?.getContext('2d');
            if (!ctx) return;
            if (ratingsDistributionChart) ratingsDistributionChart.destroy();
            ratingsDistributionChart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: ['5 Stars', '4 Stars', '3 Stars', '2 Stars', '1 Star'],
                    datasets: [{
                        label: 'Ratings Distribution',
                        data: data,
                        backgroundColor: ['#10b981', '#60a5fa', '#f59e0b', '#f97316', '#ef4444'],
                    }]
                },
                options: { responsive: true, plugins: { legend: { position: 'top' }, title: { display: true, text: 'Ratings Distribution' } } }
            });
        }

        function renderReviewsByCategoryChart(data) {
            const ctx = document.getElementById('reviewsByCategoryChart')?.getContext('2d');
            if (!ctx) return;
            if (reviewsByCategoryChart) reviewsByCategoryChart.destroy();
            reviewsByCategoryChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: ['Faculty', 'Campus', 'Courses', 'Facilities', 'Admin'],
                    datasets: [{
                        label: 'Average Rating by Category',
                        data: data,
                        backgroundColor: '#a78bfa',
                    }]
                },
                options: { responsive: true, scales: { y: { beginAtZero: true, max: 5 } }, plugins: { legend: { display: false }, title: { display: true, text: 'Average Rating by Category' } } }
            });
        }

        async function fetchAndRenderAnalyticsCharts(department = 'all') {
            try {
                const analyticsData = await apiCall(`/admin/analytics?department=${encodeURIComponent(department)}`);
                renderRatingsDistributionChart(analyticsData.ratingsDistribution);
                renderReviewsByCategoryChart(analyticsData.categoryRatings);
            } catch (error) {
                console.error("Error fetching analytics data:", error);
            }
        }

        // --- Load and Display Reviews ---
        async function loadInstituteReviews(category = 'all') {
            try {
                console.log('📝 Loading institute reviews...');
                const reviews = await apiCall('/admin/reviews');
                console.log('📝 Reviews received:', reviews);
                console.log('📝 Reviews type:', typeof reviews);
                console.log('📝 Reviews length:', reviews ? reviews.length : 'undefined');
                console.log('📝 Reviews content:', reviews);

                // Filter reviews by category if specified
                let filteredReviews = reviews;
                if (category !== 'all') {
                    filteredReviews = reviews.filter(review => review.category === category);
                }

                // Update summary statistics
                updateReviewsSummary(filteredReviews);

                // Display reviews
                displayReviews(filteredReviews);

            } catch (error) {
                console.error("❌ Error loading institute reviews:", error);
                console.error("❌ Error details:", error.message);
                document.getElementById('reviews-list').innerHTML = '<p style="text-align: center; padding: 2rem; color: var(--danger);">Error loading reviews. Please try again.</p>';
            }
        }

        function updateReviewsSummary(reviews) {
            const totalReviews = reviews.length;
            const averageRating = totalReviews > 0
                ? reviews.reduce((sum, review) => sum + review.overallRating, 0) / totalReviews
                : 0;

            // Calculate monthly reviews (current month)
            const currentMonth = new Date().getMonth();
            const currentYear = new Date().getFullYear();
            const monthlyReviews = reviews.filter(review => {
                const reviewDate = new Date(review.createdAt);
                return reviewDate.getMonth() === currentMonth && reviewDate.getFullYear() === currentYear;
            }).length;

            document.getElementById('total-reviews-count').textContent = totalReviews;
            document.getElementById('average-rating-display').textContent = `${averageRating.toFixed(1)}/5`;
            document.getElementById('monthly-reviews-count').textContent = monthlyReviews;
        }

        function displayReviews(reviews) {
            const reviewsList = document.getElementById('reviews-list');

            if (reviews.length === 0) {
                reviewsList.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-star"></i>
                        <h3>No Reviews Found</h3>
                        <p>Students haven't submitted any reviews yet.</p>
                    </div>
                `;
                return;
            }

            reviewsList.innerHTML = '';

            reviews.forEach(review => {
                const reviewItem = createReviewItem(review);
                reviewsList.appendChild(reviewItem);
            });
        }

        function createReviewItem(review) {
            const reviewItem = document.createElement('div');
            reviewItem.className = 'review-item';

            const categoryLabels = {
                'institute': 'Institute Review',
                'faculty': 'Faculty Review',
                'placements': 'Placement Review',
                'campus-life': 'Campus Life Review',
                'infrastructure': 'Infrastructure Review'
            };

            const statusLabels = {
                'published': 'Published',
                'pending': 'Pending Review',
                'rejected': 'Rejected'
            };

            const statusColors = {
                'published': 'success',
                'pending': 'warning',
                'rejected': 'danger'
            };

            reviewItem.innerHTML = `
                <div class="review-item-header">
                    <div class="review-item-info">
                        <span class="review-item-category">${categoryLabels[review.category] || review.category}</span>
                        <div class="review-item-rating">
                            ${'⭐'.repeat(review.overallRating)}
                            <span>(${review.overallRating}/5)</span>
                        </div>
                        <div class="review-item-meta">
                            <span><i class="fas fa-calendar"></i> ${new Date(review.createdAt).toLocaleDateString()}</span>
                            <span><i class="fas fa-user"></i> Anonymous Student</span>
                            ${review.department ? `<span><i class="fas fa-building"></i> ${review.department}</span>` : ''}
                        </div>
                    </div>
                    <span class="review-item-status ${statusColors[review.status]}">${statusLabels[review.status]}</span>
                </div>
                ${review.reviewText ? `<div class="review-item-body">${review.reviewText}</div>` : ''}
                ${review.ratings && Object.keys(review.ratings).length > 0 ? `
                    <div class="review-item-ratings">
                        ${Object.entries(review.ratings).map(([key, value]) => `
                            <div class="rating-detail">
                                <h4>${formatRatingLabel(key)}</h4>
                                <div class="stars">
                                    ${'⭐'.repeat(value)}
                                    <span class="score">(${value}/5)</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
            `;

            return reviewItem;
        }

        function formatRatingLabel(key) {
            const labels = {
                'institute-curriculum': 'Curriculum & Coursework',
                'institute-admin': 'Administration & Support',
                'institute-exams': 'Exam & Grading System',
                'institute-value': 'Value for Money',
                'institute-career': 'Career Opportunities',
                'placements-roles': 'Quality of Roles',
                'placements-salary': 'Salary Packages',
                'placements-internships': 'Internship Opportunities',
                'placements-support': 'Placement Support',
                'placements-alumni': 'Alumni Network',
                'campus-events': 'Events & Fests',
                'campus-clubs': 'Clubs & Societies',
                'campus-hostel': 'Hostel Life & Food',
                'campus-diversity': 'Student Diversity',
                'campus-safety': 'Safety & Security',
                'infra-labs': 'Classrooms & Labs',
                'infra-library': 'Library',
                'infra-sports': 'Sports Facilities',
                'infra-canteen': 'Canteen / Mess',
                'infra-wifi': 'Campus WiFi'
            };
            return labels[key] || key;
        }

        // --- Page-Specific Data Loading Logic ---
        function loadDataForPage(pageId) {
            switch (pageId) {
                case 'dashboard':
                    fetchInstituteStats();
                    populateDepartmentFilters();
                    break;
                case 'departments':
                    fetchAndRenderDepartments();
                    break;
                case 'faculty':
                    fetchAndRenderFaculty();
                    break;
                case 'students':
                    fetchAndRenderStudents();
                    break;
                case 'analytics':
                    populateDepartmentFilters();
                    fetchAndRenderAnalyticsCharts();
                    break;
                case 'reviews':
                    loadInstituteReviews();
                    break;
            }
        }
        
        // --- Navigation Logic ---
        navLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                if (this.classList.contains('active')) return;

                navLinks.forEach(l => l.classList.remove('active'));
                this.classList.add('active');
                const pageId = this.dataset.page;
                showPage(pageId);
                loadDataForPage(pageId);
            });
        });
        
        // --- ALL EVENT LISTENERS ARE ATTACHED HERE, ONCE ---
        const departmentFilterDash = document.getElementById('department-filter-dash');
        if (departmentFilterDash) {
            departmentFilterDash.addEventListener('change', () => fetchInstituteStats(departmentFilterDash.value));
        }
        const departmentFilterAnalytics = document.getElementById('department-filter-analytics');
        if(departmentFilterAnalytics) {
            departmentFilterAnalytics.addEventListener('change', () => fetchAndRenderAnalyticsCharts(departmentFilterAnalytics.value));
        }

        // --- Reviews Filter Event Listener ---
        const reviewCategoryFilter = document.getElementById('review-category-filter');
        if (reviewCategoryFilter) {
            reviewCategoryFilter.addEventListener('change', () => loadInstituteReviews(reviewCategoryFilter.value));
        }

        const addDepartmentBtn = document.getElementById('add-department-btn');
        if (addDepartmentBtn) {
            addDepartmentBtn.addEventListener('click', () => {
                editingDepartmentId = null;
                departmentForm.reset();
                departmentModal.querySelector('.modal-title').textContent = 'Add New Department';
                openModal(departmentModal);
            });
        }
        const addFacultyBtn = document.getElementById('add-faculty-btn');
        if (addFacultyBtn) {
            addFacultyBtn.addEventListener('click', async () => {
                editingFacultyId = null;
                facultyForm.reset();
                facultyModal.querySelector('.modal-title').textContent = 'Add New Faculty';
                try {
                    const departments = await apiCall('/admin/departments');
                    const deptDropdown = document.getElementById('faculty-dept');
                    deptDropdown.innerHTML = '<option value="" disabled selected>Select Department</option>';
                    departments.forEach(dept => deptDropdown.innerHTML += `<option value="${dept.name}">${dept.name}</option>`);
                    openModal(facultyModal);
                } catch (error) {
                    alert(`Could not load departments: ${error.message}`);
                }
            });
        }

        if (departmentForm) {
            departmentForm.addEventListener('submit', async function(e) {
                e.preventDefault();
                const departmentData = { name: document.getElementById('dept-name').value };
                try {
                    if (editingDepartmentId) {
                        await apiCall(`/admin/departments/${editingDepartmentId}`, 'PUT', departmentData);
                        alert('Department updated successfully!');
                    } else {
                        await apiCall('/admin/departments', 'POST', departmentData);
                        alert('Department added successfully!');
                    }
                    closeModal(departmentModal);
                    loadDataForPage('departments');
                    populateDepartmentFilters();
                } catch (error) {
                    alert(`Error: ${error.message}`);
                }
            });
        }
        if (facultyForm) {
            facultyForm.addEventListener('submit', async function(e) {
                e.preventDefault();
                const facultyData = {
                    name: document.getElementById('faculty-name').value,
                    subject: document.getElementById('faculty-subject').value,
                    department: document.getElementById('faculty-dept').value,
                    year: document.getElementById('faculty-year').value,
                    semester: document.getElementById('faculty-sem').value
                };
                try {
                    if (editingFacultyId) {
                        await apiCall(`/admin/faculty/${editingFacultyId}`, 'PUT', facultyData);
                        alert('Faculty updated successfully!');
                    } else {
                        await apiCall('/admin/faculty', 'POST', facultyData);
                        alert('Faculty added successfully!');
                    }
                    closeModal(facultyModal);
                    loadDataForPage('faculty');
                } catch (error) {
                    alert(`Error: ${error.message}`);
                }
            });
        }

        const mainContent = document.querySelector('.main-content');
        if (mainContent) {
            mainContent.addEventListener('click', async (e) => {
                const target = e.target.closest('button');
                if (!target) return;

                const row = target.closest('tr');
                if (!row || !row.dataset.id) return;
                
                const id = row.dataset.id;
                const currentPage = document.querySelector('.page.active').id;

                if (target.closest('#departments-tbody')) {
                    const deptName = row.cells[0].textContent;
                    if (target.classList.contains('delete-btn')) {
                        if (confirm(`Are you sure you want to delete the department "${deptName}"?`)) {
                            try {
                                await apiCall(`/admin/departments/${id}`, 'DELETE');
                                alert('Department deleted.');
                                loadDataForPage(currentPage);
                                populateDepartmentFilters();
                            } catch (error) { alert(`Error: ${error.message}`); }
                        }
                    } else if (target.classList.contains('edit-btn')) {
                        editingDepartmentId = id;
                        document.getElementById('dept-name').value = deptName;
                        departmentModal.querySelector('.modal-title').textContent = 'Edit Department';
                        openModal(departmentModal);
                    }
                } else if (target.closest('#faculty-tbody')) {
                    const facultyName = row.cells[0].textContent;
                    if (target.classList.contains('delete-btn')) {
                        if (confirm(`Are you sure you want to delete "${facultyName}"?`)) {
                            try {
                                await apiCall(`/admin/faculty/${id}`, 'DELETE');
                                alert('Faculty member deleted.');
                                loadDataForPage(currentPage);
                            } catch (error) { alert(`Error: ${error.message}`); }
                        }
                    } else if (target.classList.contains('edit-btn')) {
                        try {
                            const allFaculty = await apiCall('/admin/faculty');
                            const facultyToEdit = allFaculty.find(f => f._id === id);
                            if (!facultyToEdit) throw new Error('Could not find faculty details.');
                            editingFacultyId = id;
                            document.getElementById('faculty-name').value = facultyToEdit.name;
                            document.getElementById('faculty-subject').value = facultyToEdit.subject;
                            document.getElementById('faculty-year').value = facultyToEdit.year;
                            document.getElementById('faculty-sem').value = facultyToEdit.semester;
                            const departments = await apiCall('/admin/departments');
                            const deptDropdown = document.getElementById('faculty-dept');
                            deptDropdown.innerHTML = '<option value="" disabled>Select Department</option>';
                            departments.forEach(dept => deptDropdown.innerHTML += `<option value="${dept.name}">${dept.name}</option>`);
                            deptDropdown.value = facultyToEdit.department;
                            facultyModal.querySelector('.modal-title').textContent = 'Edit Faculty';
                            openModal(facultyModal);
                        } catch (error) { alert(`Error preparing edit form: ${error.message}`); }
                    }
                } else if (target.closest('#students-tbody')) {
                    const studentName = row.cells[0].textContent;
                    if (target.classList.contains('approve-btn')) {
                        if (confirm(`Are you sure you want to approve this student: ${studentName}?`)) {
                            try {
                                await apiCall(`/admin/students/${id}/approve`, 'PUT');
                                alert('Student approved.');
                                loadDataForPage(currentPage);
                            } catch (error) { alert(`Error: ${error.message}`); }
                        }
                    } else if (target.classList.contains('delete-btn')) {
                        if (confirm(`Are you sure you want to delete this student: ${studentName}? This action cannot be undone.`)) {
                            try {
                                await apiCall(`/admin/students/${id}`, 'DELETE');
                                alert('Student deleted.');
                                loadDataForPage(currentPage);
                            } catch (error) { alert(`Error: ${error.message}`); }
                        }
                    }
                }
            });
        }

        // --- Initial Load ---
        loadDataForPage('dashboard');
    }

    // --- SUPER ADMIN DASHBOARD SPECIFIC LOGIC ---
    if (document.body.classList.contains('super-admin-dashboard-page')) {

        if (!token || !user || user.role !== 'super_admin') {
            window.location.href = 'login.html';
            return;
        }

        if(user) {
            document.querySelector('.user-info h4').textContent = user.name;
            document.querySelector('.user-avatar').textContent = user.name.charAt(0).toUpperCase();
        }

        // --- Super Admin API Functions ---
        async function loadSuperAdminStats() {
            try {
                console.log('📊 Loading super admin stats...');
                const stats = await apiCall('/super-admin/stats');
                console.log('📊 Stats received:', stats);

                document.querySelector('.stat-card:nth-child(1) .stat-card-value').textContent = stats.totalInstitutes || 0;
                document.querySelector('.stat-card:nth-child(2) .stat-card-value').textContent = stats.totalStudents || 0;
                document.querySelector('.stat-card:nth-child(3) .stat-card-value').textContent = stats.totalReviews || 0;
                document.querySelector('.stat-card:nth-child(4) .stat-card-value').textContent = stats.pendingApprovals || 0;
            } catch (error) {
                console.error("❌ Error loading super admin stats:", error);
            }
        }

        async function loadPendingInstitutes() {
            const tbody = document.getElementById('pending-institutes-tbody');
            if (!tbody) return;

            try {
                console.log('🔍 Loading pending institutes...');
                const pendingInstitutes = await apiCall('/super-admin/pending-institutes');
                console.log('📋 Pending institutes:', pendingInstitutes);

                tbody.innerHTML = '';

                if (pendingInstitutes.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">No pending approvals</td></tr>';
                } else {
                    pendingInstitutes.forEach(institute => {
                        const row = document.createElement('tr');
                        row.dataset.id = institute._id;
                        row.innerHTML = `
                            <td>${institute.name}</td>
                            <td>${institute.location}</td>
                            <td>${institute.adminEmail}</td>
                            <td class="action-buttons">
                                <button class="btn btn-secondary btn-sm review-btn" data-id="${institute._id}">
                                    <i class="fas fa-eye"></i> Review
                                </button>
                                <button class="btn btn-success btn-sm approve-btn" data-id="${institute._id}">
                                    <i class="fas fa-check"></i> Approve
                                </button>
                                <button class="btn btn-danger btn-sm reject-btn" data-id="${institute._id}">
                                    <i class="fas fa-times"></i> Reject
                                </button>
                            </td>
                        `;
                        tbody.appendChild(row);
                    });
                }
            } catch (error) {
                console.error("❌ Error loading pending institutes:", error);
                tbody.innerHTML = `<tr><td colspan="4" style="text-align: center;">Failed to load data: ${error.message}</td></tr>`;
            }
        }

        async function loadAllInstitutes() {
            const tbody = document.getElementById('all-institutes-tbody');
            if (!tbody) return;

            try {
                console.log('🏫 Loading all institutes...');
                const institutes = await apiCall('/super-admin/institutes');
                console.log('🏫 All institutes:', institutes);

                tbody.innerHTML = '';

                if (institutes.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">No institutes found</td></tr>';
                } else {
                    institutes.forEach(institute => {
                        const statusBadge = institute.status === 'approved'
                            ? '<span class="badge success">Approved</span>'
                            : institute.status === 'pending_approval'
                            ? '<span class="badge warning">Pending</span>'
                            : '<span class="badge danger">Rejected</span>';

                        const row = document.createElement('tr');
                        row.dataset.id = institute._id;
                        row.innerHTML = `
                            <td>${institute.name}</td>
                            <td>${institute.location}</td>
                            <td>${institute.adminEmail}</td>
                            <td>${statusBadge}</td>
                        `;
                        tbody.appendChild(row);
                    });
                }
            } catch (error) {
                console.error("❌ Error loading all institutes:", error);
                tbody.innerHTML = `<tr><td colspan="4" style="text-align: center;">Failed to load data: ${error.message}</td></tr>`;
            }
        }

        // --- Modal functionality for institute review ---
        const reviewModal = document.getElementById('review-institute-modal');
        const closeModalButtons = document.querySelectorAll('.close-modal');

        closeModalButtons.forEach(button => {
            button.addEventListener('click', () => {
                if (reviewModal) reviewModal.classList.remove('active');
            });
        });

        // Close modal when clicking outside
        if (reviewModal) {
            reviewModal.addEventListener('click', (e) => {
                if (e.target === reviewModal) {
                    reviewModal.classList.remove('active');
                }
            });
        }

        async function showInstituteDetails(instituteId) {
            try {
                console.log('🔍 Getting institute details for ID:', instituteId);
                const institutes = await apiCall('/super-admin/institutes');
                const institute = institutes.find(inst => inst._id === instituteId);

                if (!institute) {
                    throw new Error('Institute not found');
                }

                console.log('📋 Institute details:', institute);

                // Populate modal with institute details
                const modal = document.getElementById('review-institute-modal');
                if (modal) {
                    document.querySelector('[data-field="name"]').textContent = institute.name || 'N/A';
                    document.querySelector('[data-field="location"]').textContent = institute.location || 'N/A';
                    document.querySelector('[data-field="website"]').href = institute.website || '#';
                    document.querySelector('[data-field="website"]').textContent = institute.website || 'N/A';
                    document.querySelector('[data-field="adminEmail"]').textContent = institute.adminEmail || 'N/A';
                    document.querySelector('[data-field="description"]').textContent = institute.description || 'N/A';

                    // Set data attributes for approve/reject buttons
                    modal.querySelector('.approve-btn').dataset.id = institute._id;
                    modal.querySelector('.reject-btn').dataset.id = institute._id;

                    modal.classList.add('active');
                }
            } catch (error) {
                console.error('❌ Error showing institute details:', error);
                alert(`Error loading institute details: ${error.message}`);
            }
        }

        // --- Event Listeners for Super Admin Actions ---
        document.addEventListener('click', async (e) => {
            const target = e.target.closest('button');
            if (!target) return;

            const currentPage = document.querySelector('.page.active').id;

            if (target.classList.contains('review-btn')) {
                const instituteId = target.dataset.id;
                console.log('👁️ Review button clicked for institute:', instituteId);
                await showInstituteDetails(instituteId);
            }

            if (target.classList.contains('approve-btn') && target.closest('.modal-footer')) {
                const instituteId = target.dataset.id;
                console.log('✅ Approve button clicked for institute:', instituteId);

                if (confirm('Are you sure you want to approve this institute?')) {
                    try {
                        await apiCall(`/super-admin/approve/${instituteId}`, 'PUT');
                        alert('Institute approved successfully!');
                        document.getElementById('review-institute-modal').classList.remove('active');
                        loadPendingInstitutes();
                        loadSuperAdminStats();
                        loadAllInstitutes();
                    } catch (error) {
                        alert(`Error approving institute: ${error.message}`);
                    }
                }
            }

            if (target.classList.contains('reject-btn') && target.closest('.modal-footer')) {
                const instituteId = target.dataset.id;
                console.log('❌ Reject button clicked for institute:', instituteId);

                if (confirm('Are you sure you want to reject this institute?')) {
                    try {
                        await apiCall(`/super-admin/reject/${instituteId}`, 'PUT');
                        alert('Institute rejected successfully!');
                        document.getElementById('review-institute-modal').classList.remove('active');
                        loadPendingInstitutes();
                        loadSuperAdminStats();
                        loadAllInstitutes();
                    } catch (error) {
                        alert(`Error rejecting institute: ${error.message}`);
                    }
                }
            }
        });

        // --- Page-Specific Data Loading for Super Admin ---
        function loadSuperAdminDataForPage(pageId) {
            switch (pageId) {
                case 'dashboard':
                    loadSuperAdminStats();
                    loadPendingInstitutes();
                    break;
                case 'analytics':
                    // Load analytics data if needed
                    break;
                case 'institutes':
                    loadAllInstitutes();
                    break;
            }
        }

        // --- Navigation Logic for Super Admin ---
        navLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                if (this.classList.contains('active')) return;

                navLinks.forEach(l => l.classList.remove('active'));
                this.classList.add('active');
                const pageId = this.dataset.page;
                showPage(pageId);
                loadSuperAdminDataForPage(pageId);
            });
        });

        // --- Initial Load for Super Admin ---
        loadSuperAdminDataForPage('dashboard');
    }
});
