const reviewsPerPage = 10;

let currentCategory = 'all';
let currentPage = 1;
let currentInstituteId = null;

document.addEventListener('DOMContentLoaded', function() {
    const urlParams = new URLSearchParams(window.location.search);
    const instituteId = urlParams.get('instituteId');

    if (!instituteId) {
        alert('No institute selected.');
        window.location.href = 'index.html';
        return;
    }

    currentInstituteId = instituteId;

    // Load institute information
    loadInstituteInfo(instituteId);

    // Load review summary
    loadReviewSummary(instituteId);

    // Load initial reviews and setup dynamic filters (this will also setup event listeners)
    loadReviews(instituteId, currentCategory, currentPage);
});

async function loadInstituteInfo(instituteId) {
    try {
        const response = await fetch(`/api/institutes/${instituteId}?t=${Date.now()}`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const institute = await response.json();

        const header = document.getElementById('institute-header');
        header.innerHTML = `
            <div class="institute-info">
                <h1>${institute.name}</h1>
                <p class="institute-location">
                    <i class="fas fa-map-marker-alt"></i>
                    ${institute.location || 'Location not specified'}
                </p>
                ${institute.website ? `
                    <p class="institute-website">
                        <i class="fas fa-globe"></i>
                        <a href="${institute.website}" target="_blank">${institute.website}</a>
                    </p>
                ` : ''}
            </div>
        `;

        // Store institute ID for review submission
        localStorage.setItem('selectedInstituteId', instituteId);

    } catch (error) {
        console.error('Error loading institute info:', error);
    }
}

async function loadReviewSummary(instituteId) {
    try {
        const response = await fetch(`/api/reviews/institute/${instituteId}/summary`);
        const summary = await response.json();

        const summaryDiv = document.getElementById('review-summary');
        
        if (summary.totalReviews === 0) {
            summaryDiv.innerHTML = `
                <div class="no-reviews">
                    <i class="fas fa-comments"></i>
                    <h3>No reviews yet</h3>
                    <p>Be the first to review this institute!</p>
                </div>
            `;
            return;
        }

        summaryDiv.innerHTML = `
            <div class="summary-stats">
                <div class="overall-rating">
                    <div class="rating-number">${summary.averageRating}</div>
                    <div class="rating-stars">
                        ${generateStars(summary.averageRating)}
                    </div>
                    <div class="rating-count">${summary.totalReviews} reviews</div>
                </div>
                
                <div class="category-breakdown">
                    ${Object.entries(summary.categoryBreakdown).map(([category, data]) => `
                        <div class="category-stat">
                            <span class="category-name">${formatCategoryName(category)}</span>
                            <div class="category-rating">
                                <div class="rating-bar">
                                    <div class="rating-fill" style="width: ${(data.averageRating / 5) * 100}%"></div>
                                </div>
                                <span class="rating-value">${data.averageRating.toFixed(1)}</span>
                            </div>
                            <span class="review-count">${data.count} reviews</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

    } catch (error) {
        console.error('Error loading review summary:', error);
    }
}

// Static demo reviews for filtering with all categories
const demoReviews = [
    {
        _id: '1',
        category: 'placements',
        overallRating: 5,
        studentStatus: 'current',
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
        reviewText: 'IIT Bombay has excellent placement opportunities. The average salary package is around 20-25 LPA, with top companies like Google, Microsoft, Amazon, and Goldman Sachs visiting the campus regularly. The placement cell is very organized and provides great support. Definitely recommend this institute for engineering aspirants focused on career growth.',
        helpful: 24,
        notHelpful: 2,
        ratings: {
            'placements-roles': 5,
            'placements-salary': 5,
            'placements-support': 5
        }
    },
    {
        _id: '2',
        category: 'campus-life',
        overallRating: 4,
        studentStatus: 'current',
        createdAt: new Date(Date.now() - 3 * 7 * 24 * 60 * 60 * 1000).toISOString(), // 3 weeks ago
        reviewText: 'Campus life at IITB is vibrant with numerous fests like Mood Indigo and Techfest. There are over 100 clubs and societies catering to various interests from sports to cultural activities. The main issue is the hostel food quality which could be improved. Overall, the experience is enriching with great peer learning opportunities.',
        helpful: 18,
        notHelpful: 1,
        ratings: {
            'campus-events': 4,
            'campus-clubs': 4,
            'campus-hostel': 3
        }
    },
    {
        _id: '3',
        category: 'faculty',
        overallRating: 4,
        studentStatus: 'current',
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), // 1 month ago
        reviewText: 'The faculty at IIT Bombay is world-class with many professors having international experience. They are supportive and always available for guidance. The curriculum is rigorous but well-designed. Some professors could be more engaging during lectures, but overall the academic experience is excellent. The institute invests heavily in research facilities.',
        helpful: 32,
        notHelpful: 0,
        ratings: {}
    },
    {
        _id: '4',
        category: 'infrastructure',
        overallRating: 4,
        studentStatus: 'alumnus',
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
        reviewText: 'The infrastructure at IITB is impressive with modern classrooms, excellent laboratories, and state-of-the-art research facilities. The library is well-equipped with digital resources and the sports complex provides facilities for all major sports. The campus maintenance could be better, but overall the facilities support excellent learning environment.',
        helpful: 15,
        notHelpful: 3,
        ratings: {
            'infra-labs': 5,
            'infra-library': 4,
            'infra-sports': 4,
            'infra-canteen': 3
        }
    },
    {
        _id: '5',
        category: 'institute',
        overallRating: 4,
        studentStatus: 'current',
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago
        reviewText: 'IIT Bombay provides an excellent academic environment with strong emphasis on research and innovation. The institute-especially department of Computer Science-is well-regarded globally. Administration is quite efficient and student support services are adequate. The curriculum prepares students well for industry and higher studies.',
        helpful: 28,
        notHelpful: 4,
        ratings: {
            'institute-curriculum': 4,
            'institute-admin': 4,
            'institute-value': 5
        }
    }
];

async function loadReviews(instituteId, category, page) {
    try {
        // Try to fetch from API first
        const params = new URLSearchParams({
            category,
            page: page.toString(),
            limit: reviewsPerPage.toString()
        });

        const response = await fetch(`/api/reviews/institute/${instituteId}?${params}`);
        if (response.ok) {
            const data = await response.json();
            displayDynamicFilters(data.reviews);
            displayReviews(data.reviews);
            displayPagination(data.pagination);
        } else {
            throw new Error('API not available');
        }
    } catch (error) {
        // Fallback to filtering static demo reviews
        console.log('Using demo reviews for filtering');

        // Generate dynamic filters based on available categories
        displayDynamicFilters(demoReviews);

        let filteredReviews = demoReviews;

        if (category && category !== 'all') {
            filteredReviews = demoReviews.filter(review => review.category === category);
        }

        // Simple pagination for demo
        const startIndex = (page - 1) * reviewsPerPage;
        const endIndex = startIndex + reviewsPerPage;
        const paginatedReviews = filteredReviews.slice(startIndex, endIndex);

        displayReviews(paginatedReviews);

        // Simple pagination display
        const totalPages = Math.ceil(filteredReviews.length / reviewsPerPage);
        const pagination = {
            currentPage: page,
            totalPages: totalPages,
            hasPrev: page > 1,
            hasNext: page < totalPages
        };
        displayPagination(pagination);
    }
}

// Function to display dynamic filter categories
function displayDynamicFilters(allReviews) {
    // Calculate category counts
    const categoryCounts = {};
    allReviews.forEach(review => {
        categoryCounts[review.category] = (categoryCounts[review.category] || 0) + 1;
    });

    // Get unique categories with counts
    const availableCategories = Object.keys(categoryCounts).sort();

    // Generate filter tabs HTML
    const filterContainer = `
        <button class="filter-tab ${currentCategory === 'all' ? 'active' : ''}" data-category="all">
            <i class="fas fa-list"></i>
            All Reviews (${allReviews.length})
        </button>
        ${availableCategories.map(cat => `
            <button class="filter-tab ${currentCategory === cat ? 'active' : ''}" data-category="${cat}">
                ${getCategoryIcon(cat)}
                ${formatCategoryName(cat)} (${categoryCounts[cat]})
            </button>
        `).join('')}
    `;

    // Update the filter container
    const filterTabs = document.querySelector('.filter-tabs');
    if (filterTabs) {
        filterTabs.innerHTML = filterContainer;

        // Re-attach event listeners to new dynamically generated tabs
        const newFilterTabs = document.querySelectorAll('.filter-tab');
        newFilterTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                newFilterTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');

                currentCategory = tab.dataset.category;
                currentPage = 1;
                loadReviews(currentInstituteId, currentCategory, currentPage);
            });
        });
    }
}

// Helper function to get appropriate icon for each category
function getCategoryIcon(category) {
    const icons = {
        'institute': '<i class="fas fa-university"></i>',
        'placements': '<i class="fas fa-briefcase"></i>',
        'campus-life': '<i class="fas fa-users"></i>',
        'infrastructure': '<i class="fas fa-building"></i>',
        'faculty': '<i class="fas fa-chalkboard-teacher"></i>'
    };
    return icons[category] || '<i class="fas fa-tag"></i>';
}

function displayReviews(reviews) {
    const reviewsList = document.getElementById('reviews-list');

    if (reviews.length === 0) {
        reviewsList.innerHTML = `
            <div class="no-reviews">
                <i class="fas fa-search"></i>
                <h3>No reviews found</h3>
                <p>No reviews match the selected criteria.</p>
            </div>
        `;
        return;
    }

    reviewsList.innerHTML = reviews.map(review => `
        <div class="review-card">
            <div class="review-header">
                <div class="review-meta">
                    <span class="review-category">
                        <i class="fas fa-tag"></i>
                        ${formatCategoryName(review.category)}
                    </span>
                    <span class="review-status">
                        <i class="fas fa-user-graduate"></i>
                        ${review.studentStatus === 'current' ? 'Current Student' : 'Alumnus'}
                    </span>
                    <span class="review-date">
                        <i class="fas fa-calendar"></i>
                        ${formatDate(review.createdAt)}
                    </span>
                </div>
                <div class="review-rating">
                    <div class="stars">
                        ${generateStars(review.overallRating)}
                    </div>
                    <span class="rating-number">${review.overallRating}/5</span>
                </div>
            </div>

            ${review.category !== 'faculty' ? `
                <div class="category-ratings">
                    ${Object.entries(review.ratings).map(([key, value]) => `
                        <div class="rating-item">
                            <span class="rating-label">${formatRatingLabel(key)}</span>
                            <div class="rating-display">
                                ${generateStars(value)}
                                <span class="rating-value">${value}/5</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : ''}

            ${review.reviewText ? `
                <div class="review-text">
                    <p>${review.reviewText}</p>
                </div>
            ` : ''}

            <div class="review-actions">
                <button class="action-btn helpful" onclick="markHelpful('${review._id}', 'helpful')">
                    <i class="fas fa-thumbs-up"></i>
                    Helpful (${review.helpful || 0})
                </button>
                <button class="action-btn not-helpful" onclick="markHelpful('${review._id}', 'notHelpful')">
                    <i class="fas fa-thumbs-down"></i>
                    Not Helpful (${review.notHelpful || 0})
                </button>
            </div>
        </div>
    `).join('');
}

function displayPagination(pagination) {
    const paginationDiv = document.getElementById('pagination');

    if (pagination.totalPages <= 1) {
        paginationDiv.innerHTML = '';
        return;
    }

    let paginationHtml = '<div class="pagination-controls">';

    if (pagination.hasPrev) {
        paginationHtml += `<button onclick="changePage(${pagination.currentPage - 1})">Previous</button>`;
    }

    // Page numbers
    const startPage = Math.max(1, pagination.currentPage - 2);
    const endPage = Math.min(pagination.totalPages, pagination.currentPage + 2);

    for (let i = startPage; i <= endPage; i++) {
        paginationHtml += `
            <button class="page-number ${i === pagination.currentPage ? 'active' : ''}" 
                    onclick="changePage(${i})">${i}</button>
        `;
    }

    if (pagination.hasNext) {
        paginationHtml += `<button onclick="changePage(${pagination.currentPage + 1})">Next</button>`;
    }

    paginationHtml += '</div>';
    paginationDiv.innerHTML = paginationHtml;
}

function changePage(newPage) {
    currentPage = newPage;
    loadReviews(currentInstituteId, currentCategory, currentPage);

    // Scroll to top of reviews
    document.querySelector('.reviews-list').scrollIntoView({ behavior: 'smooth' });
}

async function markHelpful(reviewId, action) {
    const token = localStorage.getItem('token');
    if (!token) {
        alert('Please log in to rate reviews.');
        return;
    }

    try {
        const response = await fetch(`/api/reviews/${reviewId}/${action}`, {
            method: 'POST',
            headers: {
                'x-auth-token': token
            }
        });

        if (response.ok) {
            // Reload reviews to update counts
            loadReviews(currentInstituteId, currentCategory, currentPage);
        } else {
            const result = await response.json();
            alert(result.message);
        }
    } catch (error) {
        console.error('Error marking review:', error);
    }
}

// Helper functions
function generateStars(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    let stars = '';

    for (let i = 0; i < fullStars; i++) {
        stars += '<i class="fas fa-star"></i>';
    }

    if (hasHalfStar) {
        stars += '<i class="fas fa-star-half-alt"></i>';
    }

    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
        stars += '<i class="far fa-star"></i>';
    }

    return stars;
}

function formatCategoryName(category) {
    const names = {
        'institute': 'Institute & Department',
        'placements': 'Placements',
        'campus-life': 'Campus Life',
        'infrastructure': 'Infrastructure',
        'faculty': 'Faculty'
    };
    return names[category] || category;
}

function formatRatingLabel(key) {
    const labels = {
        'institute-curriculum': 'Curriculum & Coursework',
        'institute-admin': 'Administration & Support',
        'institute-exams': 'Exam & Grading System',
        'institute-value': 'Value for Money',
        'institute-career': 'Career Opportunities',
        'placements-roles': 'Quality of Roles Offered',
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

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
        return '1 day ago';
    } else if (diffDays < 7) {
        return `${diffDays} days ago`;
    } else if (diffDays < 30) {
        const weeks = Math.floor(diffDays / 7);
        return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
    } else {
        return date.toLocaleDateString();
    }
}
