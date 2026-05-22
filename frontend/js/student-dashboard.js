document.addEventListener('DOMContentLoaded', function() {
    // --- SHARED LOGIC ---
    const navLinks = document.querySelectorAll('.nav-link');
    const pages = document.querySelectorAll('.page');
    const API_BASE_URL = 'http://localhost:5005/api';
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));

    // --- Authentication Check ---
    console.log("🔐 Checking student authentication...");
    console.log("🔑 Token found:", token ? 'YES' : 'NO');
    console.log("👤 User object found:", user ? 'YES' : 'NO');

    if (user) {
        console.log("👤 User details:", {
            name: user.name,
            email: user.email,
            role: user.role
        });
    }

    if (!token || !user || user.role !== 'student') {
        console.error("❌ Authentication failed - redirecting to login");
        alert('You are not authorized to view this page. Please log in.');
        window.location.href = 'login.html';
        return;
    }

    console.log("✅ Student authentication successful");

    function showPage(pageId) {
        pages.forEach(page => page.classList.remove('active'));
        const targetPage = document.getElementById(pageId);
        if (targetPage) {
            targetPage.classList.add('active');
        }
    }

    // --- API Call Function ---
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

    // --- Refresh User Data from Server ---
    async function refreshUserData() {
        try {
            console.log('🔄 Refreshing user data from server...');
            const freshUserData = await apiCall('/auth/me'); // Get current user data
            console.log('✅ Fresh user data received:', freshUserData);

            // Update localStorage with complete user data
            localStorage.setItem('user', JSON.stringify(freshUserData.user));

            // Update user object reference
            Object.assign(user, freshUserData.user);

            console.log('💾 Updated localStorage with fresh data');
            return freshUserData.user;

        } catch (error) {
            console.error('❌ Error refreshing user data:', error);
            return null;
        }
    }

    // --- Load Student Statistics ---
    async function loadStudentStats() {
        try {
            console.log('📊 Loading student statistics...');
            const stats = await apiCall('/students/stats');
            console.log('📊 Student stats received:', stats);

            // Update reviews submitted count
            document.getElementById('reviews-count').textContent = stats.reviewsSubmitted || 0;

            // Update pending reviews count
            const reviews = await apiCall('/students/reviews');
            const pendingCount = reviews.filter(review => review.status === 'pending').length;
            document.getElementById('pending-count').textContent = pendingCount || 0;

        } catch (error) {
            console.error("❌ Error loading student stats:", error);
            document.getElementById('reviews-count').textContent = '0';
            document.getElementById('pending-count').textContent = '0';
        }
    }

    // --- Load Institute Information ---
    async function loadInstituteInfo() {
        try {
            console.log('🏫 Loading institute information...');
            const institute = await apiCall(`/students/institute/${user.institute_id}`);
            console.log('🏫 Institute info received:', institute);

            if (institute) {
                document.getElementById('profile-institute').textContent = institute.name;
                document.getElementById('student-institute-sidebar').textContent = institute.name;
            }

        } catch (error) {
            console.error("❌ Error loading institute info:", error);
        }
    }

    // --- Load Student Reviews ---
    async function loadStudentReviews() {
        try {
            console.log('📝 Loading student reviews...');
            const reviews = await apiCall('/students/reviews');
            console.log('📝 Reviews received:', reviews);

            const pendingContainer = document.getElementById('pending-reviews-container');
            const pastContainer = document.getElementById('past-reviews-container');

            // Clear containers
            pendingContainer.innerHTML = '';
            pastContainer.innerHTML = '';

            if (reviews.length === 0) {
                pendingContainer.innerHTML = '<p style="padding: 1.5rem; text-align: center; color: var(--text-muted);">You have no pending reviews.</p>';
                pastContainer.innerHTML = '<p style="padding: 1.5rem; text-align: center; color: var(--text-muted);">You haven\'t submitted any reviews yet.</p>';
                return;
            }

            // Separate pending and past reviews
            const pendingReviews = reviews.filter(review => review.status === 'pending');
            const pastReviews = reviews.filter(review => review.status !== 'pending');

            // Display pending reviews
            if (pendingReviews.length === 0) {
                pendingContainer.innerHTML = '<p style="padding: 1.5rem; text-align: center; color: var(--text-muted);">You have no pending reviews.</p>';
            } else {
                pendingReviews.forEach(review => {
                    const reviewCard = createReviewCard(review, true);
                    pendingContainer.appendChild(reviewCard);
                });
            }

            // Display past reviews
            if (pastReviews.length === 0) {
                pastContainer.innerHTML = '<p style="padding: 1.5rem; text-align: center; color: var(--text-muted);">You haven\'t submitted any reviews yet.</p>';
            } else {
                pastReviews.forEach(review => {
                    const reviewCard = createReviewCard(review, false);
                    pastContainer.appendChild(reviewCard);
                });
            }

        } catch (error) {
            console.error("❌ Error loading student reviews:", error);
            document.getElementById('pending-reviews-container').innerHTML = '<p style="padding: 1.5rem; text-align: center; color: var(--danger);">Error loading reviews. Please try again.</p>';
            document.getElementById('past-reviews-container').innerHTML = '<p style="padding: 1.5rem; text-align: center; color: var(--danger);">Error loading reviews. Please try again.</p>';
        }
    }

    // --- Create Review Card ---
    function createReviewCard(review, isPending) {
        const card = document.createElement('div');
        card.className = 'review-card';
        card.innerHTML = `
            <div class="review-header">
                <h3>${review.instituteName || 'Institute'}</h3>
                <span class="review-status ${isPending ? 'pending' : 'approved'}">
                    ${isPending ? 'Pending Approval' : 'Approved'}
                </span>
            </div>
            <div class="review-content">
                <p><strong>Department:</strong> ${review.department || 'N/A'}</p>
                <p><strong>Overall Rating:</strong> ${'⭐'.repeat(review.overallRating || 0)}</p>
                <p><strong>Date:</strong> ${new Date(review.createdAt).toLocaleDateString()}</p>
                ${review.comments ? `<p><strong>Comments:</strong> ${review.comments}</p>` : ''}
            </div>
            ${isPending ? `
                <div class="review-actions">
                    <button class="btn btn-secondary btn-sm edit-review-btn" data-id="${review._id}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-danger btn-sm delete-review-btn" data-id="${review._id}">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            ` : ''}
        `;
        return card;
    }

    // --- Populate Profile Data ---
    function populateProfileData() {
        if (!user) return;

        console.log('👤 Populating profile data for:', user.name);
        console.log('👤 User object:', user);

        // Populate profile information
        document.getElementById('profile-avatar').textContent = user.name.charAt(0).toUpperCase();
        document.getElementById('profile-name').textContent = user.name;
        document.getElementById('profile-email').textContent = user.email;
        document.getElementById('profile-department').textContent = user.department || 'Not specified';
        document.getElementById('profile-year').textContent = user.year || 'Not specified';
        document.getElementById('profile-semester').textContent = user.semester || 'Not specified';

        // Load institute information
        if (user.institute_id) {
            loadInstituteInfo();
        }
    }

    // --- Page-Specific Data Loading ---
    async function loadDataForPage(pageId) {
        switch (pageId) {
            case 'dashboard':
                await loadStudentStats();
                break;
            case 'profile':
                populateProfileData();
                break;
            case 'reviews':
                await loadStudentReviews();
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

    // --- Initial Load ---
    async function initializeDashboard() {
        console.log('🚀 Initializing student dashboard...');

        if (user) {
            document.getElementById('student-name-sidebar').textContent = user.name;
            document.getElementById('student-name-header').textContent = user.name;
            document.querySelector('.user-avatar').textContent = user.name.charAt(0).toUpperCase();
        }

        // Load data for the default page
        await loadDataForPage('dashboard');
    }

    // --- Write Review Button Functionality ---
    document.addEventListener('click', function(e) {
        const target = e.target.closest('#write-review-btn');
        if (target) {
            console.log('📝 Write review button clicked');
            e.preventDefault();
            openWriteReviewModal();
        }
    });

    // --- Open Write Review Modal ---
    function openWriteReviewModal() {
        console.log('🔄 Redirecting to review form page...');
        window.location.href = 'student-reviews.html';
    }

    // --- Refresh Profile Data Functionality ---
    document.addEventListener('click', function(e) {
        const target = e.target.closest('#refresh-profile-btn');
        if (target) {
            console.log('🔄 Refresh profile button clicked');
            e.preventDefault();
            refreshAndReloadProfile();
        }
    });

    // --- Refresh and Reload Profile Data ---
    async function refreshAndReloadProfile() {
        try {
            console.log('🔄 Refreshing all profile data...');

            // Show loading state
            document.getElementById('profile-department').textContent = 'Loading...';
            document.getElementById('profile-year').textContent = 'Loading...';
            document.getElementById('profile-semester').textContent = 'Loading...';
            document.getElementById('profile-institute').textContent = 'Loading...';

            // Refresh user data from server
            const freshUser = await refreshUserData();

            if (freshUser) {
                // Reload profile data with fresh information
                populateProfileData();

                // Reload institute information if available
                if (freshUser.institute_id) {
                    await loadInstituteInfo();
                }

                // Show success message
                alert('Profile data refreshed successfully!');

                console.log('✅ Profile data refreshed successfully');
            } else {
                throw new Error('Failed to refresh user data');
            }

        } catch (error) {
            console.error('❌ Error refreshing profile data:', error);
            alert(`Error refreshing data: ${error.message}`);

            // Restore original data on error
            populateProfileData();
        }
    }

    // --- Update Profile Functionality ---
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('update-profile-btn') || e.target.closest('.update-profile-btn')) {
            console.log('📝 Update profile button clicked');
            e.preventDefault();
            openUpdateProfileModal();
        }
    });

    // --- Update Profile Modal ---
    function openUpdateProfileModal() {
        // Create modal if it doesn't exist
        if (!document.getElementById('update-profile-modal')) {
            createUpdateProfileModal();
        }

        const modal = document.getElementById('update-profile-modal');
        if (modal) {
            // Populate form with current user data
            document.getElementById('update-name').value = user.name;
            document.getElementById('update-department').value = user.department || '';
            document.getElementById('update-year').value = user.year || '';
            document.getElementById('update-semester').value = user.semester || '';

            modal.classList.add('active');
        }
    }



    // --- Create Update Profile Modal ---
    function createUpdateProfileModal() {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'update-profile-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2 class="modal-title">Update Profile</h2>
                    <button class="close-modal">&times;</button>
                </div>
                <form id="update-profile-form">
                    <div class="modal-body">
                        <div class="form-group">
                            <label for="update-name">Full Name</label>
                            <input type="text" id="update-name" required>
                        </div>
                        <div class="form-group">
                            <label for="update-department">Department</label>
                            <input type="text" id="update-department" required>
                        </div>
                        <div class="form-group">
                            <label for="update-year">Year</label>
                            <select id="update-year" required>
                                <option value="">Select Year</option>
                                <option value="First Year">First Year</option>
                                <option value="Second Year">Second Year</option>
                                <option value="Third Year">Third Year</option>
                                <option value="Fourth Year">Fourth Year</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="update-semester">Semester</label>
                            <select id="update-semester" required>
                                <option value="">Select Semester</option>
                                <option value="Sem 1">Semester 1</option>
                                <option value="Sem 2">Semester 2</option>
                                <option value="Sem 3">Semester 3</option>
                                <option value="Sem 4">Semester 4</option>
                                <option value="Sem 5">Semester 5</option>
                                <option value="Sem 6">Semester 6</option>
                                <option value="Sem 7">Semester 7</option>
                                <option value="Sem 8">Semester 8</option>
                            </select>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary close-modal">Cancel</button>
                        <button type="submit" class="btn btn-primary">Update Profile</button>
                    </div>
                </form>
            </div>
        `;

        // Add modal styles
        const style = document.createElement('style');
        style.textContent = `
            .modal-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 1000;
            }
            .modal-content {
                background: var(--bg-secondary);
                border-radius: 12px;
                width: 90%;
                max-width: 500px;
                max-height: 90vh;
                overflow-y: auto;
            }
            .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 1.5rem;
                border-bottom: 1px solid var(--border);
            }
            .modal-title {
                font-size: 1.2rem;
                font-weight: 600;
            }
            .close-modal {
                background: none;
                border: none;
                font-size: 1.5rem;
                cursor: pointer;
                color: var(--text-light);
            }
            .modal-body {
                padding: 1.5rem;
            }
            .form-group {
                margin-bottom: 1rem;
            }
            .form-group label {
                display: block;
                margin-bottom: 0.5rem;
                font-weight: 500;
                color: var(--text-dark);
            }
            .form-group input, .form-group select {
                width: 100%;
                padding: 0.75rem;
                border: 1px solid var(--border);
                border-radius: 8px;
                font-size: 0.9rem;
            }
            .modal-footer {
                display: flex;
                justify-content: flex-end;
                gap: 1rem;
                padding: 1.5rem;
                border-top: 1px solid var(--border);
            }
        `;
        document.head.appendChild(style);

        // Add event listeners
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });

        modal.querySelector('.close-modal').addEventListener('click', function() {
            modal.classList.remove('active');
        });

        modal.querySelector('#update-profile-form').addEventListener('submit', async function(e) {
            e.preventDefault();

            const updateData = {
                name: document.getElementById('update-name').value,
                department: document.getElementById('update-department').value,
                year: document.getElementById('update-year').value,
                semester: document.getElementById('update-semester').value
            };

            try {
                console.log('📝 Updating profile with data:', updateData);
                const result = await apiCall('/students/profile', 'PUT', updateData);

                console.log('✅ Profile updated successfully');

                // Update localStorage with new user data
                localStorage.setItem('user', JSON.stringify(result.user));

                // Close modal and refresh profile data
                modal.classList.remove('active');
                alert('Profile updated successfully!');

                // Refresh profile page if currently active
                const activePage = document.querySelector('.page.active').id;
                if (activePage === 'profile') {
                    populateProfileData();
                }

                // Update sidebar name if it changed
                if (result.user.name !== user.name) {
                    document.getElementById('student-name-sidebar').textContent = result.user.name;
                    document.getElementById('student-name-header').textContent = result.user.name;
                    document.querySelector('.user-avatar').textContent = result.user.name.charAt(0).toUpperCase();
                }

            } catch (error) {
                console.error('❌ Error updating profile:', error);
                alert(`Error updating profile: ${error.message}`);
            }
        });

        document.body.appendChild(modal);
    }

    // --- Initialize Dashboard ---
    initializeDashboard();
});
