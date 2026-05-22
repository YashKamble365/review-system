document.addEventListener('DOMContentLoaded', function() {
    const searchBar = document.getElementById('search-bar');
    const searchResults = document.getElementById('search-results');
    let institutes = [];
    let filteredInstitutes = [];

    // Fetch all approved institutes on page load
    fetchInstitutes();

    // Listen for input changes
    searchBar.addEventListener('input', function() {
        const query = this.value.toLowerCase().trim();
        if (query.length === 0) {
            searchResults.innerHTML = '';
            return;
        }

        filteredInstitutes = institutes.filter(institute =>
            institute.name.toLowerCase().includes(query)
        );

        displayResults(filteredInstitutes);
    });

    // Search on button click
    document.getElementById('search-button').addEventListener('click', function() {
        const query = searchBar.value.toLowerCase().trim();
        if (query.length === 0) {
            // Show all if empty
            displayResults(institutes.slice(0, 10)); // Show first 10
            return;
        }

        filteredInstitutes = institutes.filter(institute =>
            institute.name.toLowerCase().includes(query)
        );

        displayResults(filteredInstitutes);
    });

    async function fetchInstitutes() {
        try {
            const response = await fetch('/api/institutes');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            institutes = data;
            console.log('Fetched institutes:', institutes); // Debug log
        } catch (error) {
            console.error('Error fetching institutes:', error);
            // If running locally without server, try full URL
            if (window.location.protocol === 'file:') {
                try {
                    const response = await fetch('http://localhost:5005/api/institutes');
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                    const data = await response.json();
                    institutes = data;
                    console.log('Fetched institutes via localhost:', institutes);
                } catch (fallbackError) {
                    console.error('Fallback fetch also failed:', fallbackError);
                    // Fallback: use dummy data
                    institutes = [
                        {_id: '1', name: 'IIT Bombay'},
                        {_id: '2', name: 'IIT Madras'},
                        {_id: '3', name: 'IIT Delhi'},
                        {_id: '4', name: 'Yale University'}
                    ];
                    console.log('Using fallback data:', institutes);
                }
            }
        }
    }

    function displayResults(results) {
        if (results.length === 0) {
            searchResults.innerHTML = '<p class="no-results">No colleges found matching your search.</p>';
            return;
        }

        const resultsHtml = results.map(institute => `
            <div class="result-item">
                <h4>${institute.name}</h4>
                <a href="institute-reviews.html?instituteId=${institute._id}" class="result-link">View Reviews & Profile</a>
            </div>
        `).join('');

        searchResults.innerHTML = `<div class="results-container">${resultsHtml}</div>`;
    }
});
