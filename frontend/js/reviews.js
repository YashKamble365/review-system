document.addEventListener('DOMContentLoaded', function() {
    // --- Authentication Check ---
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    const API_BASE_URL = 'http://localhost:5005/api';

    console.log("🔐 Checking authentication for review form...");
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

    console.log("✅ Student authentication successful for review form");

    const categorySelect = document.getElementById('review-category');
    const dynamicSections = document.querySelectorAll('.dynamic-section');
    const attachmentSection = document.getElementById('attachment-section');
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('attachments');
    const reviewForm = document.querySelector('.review-form');

    // Store ratings data
    let ratingsData = {};
    let selectedFiles = [];

    function updateForm() {
        const selectedCategory = categorySelect.value;

        // Hide all dynamic sections first
        dynamicSections.forEach(section => section.style.display = 'none');
        if (attachmentSection) {
            attachmentSection.style.display = 'none';
        }

        // Show the relevant section based on selection
        switch (selectedCategory) {
            case 'faculty':
                document.getElementById('faculty-selection').style.display = 'block';
                break;
            case 'placements':
                document.getElementById('placements-fields').style.display = 'block';
                break;
            case 'campus-life':
                document.getElementById('campus-life-fields').style.display = 'block';
                if (attachmentSection) {
                    attachmentSection.style.display = 'block';
                }
                break;
            case 'infrastructure':
                document.getElementById('infrastructure-fields').style.display = 'block';
                if (attachmentSection) {
                    attachmentSection.style.display = 'block';
                }
                break;
            case 'institute':
                document.getElementById('institute-fields').style.display = 'block';
                break;
        }
    }

    // Collect ratings from star inputs
    function collectRatings() {
        const starGroups = document.querySelectorAll('.star-rating');
        ratingsData = {};
        
        starGroups.forEach(group => {
            const inputs = group.querySelectorAll('input[type="radio"]:checked');
            inputs.forEach(input => {
                const name = input.name;
                const value = parseInt(input.value);
                ratingsData[name] = value;
            });
        });
        
        return ratingsData;
    }

    // Handle file dropzone click
    if (dropzone && fileInput) {
        dropzone.addEventListener('click', () => fileInput.click());

        // Handle drag and drop
        dropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropzone.classList.add('dragover');
        });

        dropzone.addEventListener('dragleave', () => {
            dropzone.classList.remove('dragover');
        });

        dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropzone.classList.remove('dragover');
            
            const files = Array.from(e.dataTransfer.files);
            handleFiles(files);
        });

        // Handle file selection
        fileInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            handleFiles(files);
        });
    }

    function handleFiles(files) {
        selectedFiles = files;
        const dropzoneText = dropzone.querySelector('p');
        
        if (files.length > 0) {
            let fileNames = files.map(file => file.name).join(', ');
            if (fileNames.length > 50) {
                fileNames = fileNames.substring(0, 47) + '...';
            }
            dropzoneText.textContent = `${files.length} file(s) selected: ${fileNames}`;
        } else {
            dropzoneText.textContent = 'Drag & drop files here or click to browse';
        }
    }

    // Handle form submission
    if (reviewForm) {
        reviewForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Collect form data
            const category = categorySelect.value;
            const overallRating = document.querySelector('input[name="rating"]:checked')?.value;
            const studentStatus = document.querySelector('input[name="student-status"]:checked')?.value;
            const reviewText = document.getElementById('review-text')?.value || '';
            
            // Get institute ID from user's institute_id
            const instituteId = user.institute_id;

            if (!instituteId) {
                alert('Your institute information is missing. Please update your profile.');
                return;
            }

            // Collect ratings
            const ratings = collectRatings();
            
            if (!overallRating) {
                alert('Please provide an overall rating.');
                return;
            }

            // Prepare review data
            const reviewData = {
                category,
                ratings,
                overallRating,
                studentStatus,
                reviewText,
                instituteId
            };

            try {
                // Get auth token
                const token = localStorage.getItem('token');
                if (!token) {
                    alert('Please log in to submit a review.');
                    window.location.href = 'login.html';
                    return;
                }

                // Submit review
                const response = await fetch(`${API_BASE_URL}/reviews/submit`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-auth-token': token
                    },
                    body: JSON.stringify(reviewData)
                });

                const result = await response.json();

                if (response.ok) {
                    alert('Review submitted successfully!');
                    // Redirect back to student dashboard reviews page
                    window.location.href = 'student-dashboard.html#reviews';
                } else {
                    alert(`Error: ${result.message}`);
                }

            } catch (error) {
                console.error('Error submitting review:', error);
                alert('Error submitting review. Please try again.');
            }
        });
    }

    // Initialize form
    if (categorySelect) {
        categorySelect.addEventListener('change', updateForm);
        updateForm();
    }

    // Star rating interaction
    const starRatings = document.querySelectorAll('.star-rating');
    starRatings.forEach(rating => {
        const stars = rating.querySelectorAll('label');
        stars.forEach((star, index) => {
            star.addEventListener('mouseenter', () => {
                // Highlight stars up to the hovered one
                for (let i = 0; i <= index; i++) {
                    stars[i].classList.add('hover');
                }
            });
            
            star.addEventListener('mouseleave', () => {
                // Remove hover effect
                stars.forEach(s => s.classList.remove('hover'));
            });
        });
    });
});
