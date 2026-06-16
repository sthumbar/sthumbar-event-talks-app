// JavaScript for BigQuery Release Notes Tracker

document.addEventListener('DOMContentLoaded', () => {
    // State
    let releases = [];
    let activeFilter = 'all';
    let searchQuery = '';
    let selectedItem = null;

    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search');
    const filterChips = document.querySelectorAll('.filter-chip');
    const syncText = document.getElementById('sync-text');
    
    // States elements
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const emptyState = document.getElementById('empty-state');
    const errorMessage = document.getElementById('error-message');
    const retryBtn = document.getElementById('retry-btn');
    const clearFiltersBtn = document.getElementById('clear-filters-btn');
    const notesGrid = document.getElementById('notes-grid');

    // Tweet Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const closeModalBtn = document.getElementById('close-modal');
    const cancelTweetBtn = document.getElementById('cancel-tweet-btn');
    const sendTweetBtn = document.getElementById('send-tweet-btn');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const previewUpdateTag = document.getElementById('preview-update-tag');
    const previewUpdateDate = document.getElementById('preview-update-date');
    const previewUpdateText = document.getElementById('preview-update-text');
    const charProgressBar = document.getElementById('char-progress-bar');
    const charCountText = document.getElementById('char-count-text');
    const hashtagChips = document.querySelectorAll('.hashtag-chip');

    // Toast Container
    const toastContainer = document.getElementById('toast-container');

    // 1. Fetching Release Notes from API
    async function fetchReleases(forceRefresh = false) {
        showState('loading');
        refreshBtn.disabled = true;
        const spinner = refreshBtn.querySelector('.spinner-icon');
        if (spinner) spinner.classList.add('spinning');

        try {
            const response = await fetch(`/api/releases?refresh=${forceRefresh}`);
            if (!response.ok) throw new Error('API server returned an error');
            const data = await response.json();
            
            if (data.success) {
                releases = data.entries;
                
                // Update Badge Counts
                updateBadges();
                
                // Render Cards
                filterAndRender();
                
                // Update Sync Status
                const date = new Date(data.last_fetched * 1000);
                const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                syncText.textContent = `Synced at ${timeString}`;
                
                showToast(forceRefresh ? 'Release notes refreshed successfully!' : 'Release notes loaded', 'success');
            } else {
                throw new Error(data.error || 'Failed to fetch release notes');
            }
        } catch (error) {
            console.error('Fetch error:', error);
            if (releases.length > 0) {
                // If we have cached releases in memory already, just warn the user rather than blowing away the UI
                showToast('Failed to refresh feed. Showing offline data.', 'warning');
                filterAndRender();
            } else {
                errorMessage.textContent = error.message || 'Could not connect to the release feed.';
                showState('error');
            }
        } finally {
            refreshBtn.disabled = false;
            if (spinner) spinner.classList.remove('spinning');
        }
    }

    // 2. Helper to switch states
    function showState(state) {
        loadingState.style.display = state === 'loading' ? 'block' : 'none';
        errorState.style.display = state === 'error' ? 'block' : 'none';
        emptyState.style.display = state === 'empty' ? 'block' : 'none';
        notesGrid.style.display = state === 'grid' ? 'grid' : 'none';
    }

    // 3. Update Badge Counter on chips
    function updateBadges() {
        const counts = {
            all: releases.length,
            Feature: 0,
            Change: 0,
            Breaking: 0,
            Issue: 0,
            Announcement: 0
        };

        releases.forEach(item => {
            const type = item.type;
            if (counts[type] !== undefined) {
                counts[type]++;
            } else {
                // Handle arbitrary types if any, categorize under generic change or all
            }
        });

        document.getElementById('badge-all').textContent = counts.all;
        document.getElementById('badge-feature').textContent = counts.Feature;
        document.getElementById('badge-change').textContent = counts.Change;
        document.getElementById('badge-breaking').textContent = counts.Breaking;
        document.getElementById('badge-issue').textContent = counts.Issue;
        document.getElementById('badge-announcement').textContent = counts.Announcement;
    }

    // 4. Filtering and rendering logic
    function filterAndRender() {
        if (releases.length === 0) {
            showState('empty');
            return;
        }

        // Apply active filter chip
        let filtered = releases;
        if (activeFilter !== 'all') {
            filtered = filtered.filter(item => item.type.toLowerCase() === activeFilter.toLowerCase());
        }

        // Apply search query
        if (searchQuery.trim() !== '') {
            const query = searchQuery.toLowerCase().trim();
            filtered = filtered.filter(item => 
                item.text.toLowerCase().includes(query) || 
                item.type.toLowerCase().includes(query) || 
                item.date.toLowerCase().includes(query)
            );
        }

        // Handle empty search results
        if (filtered.length === 0) {
            showState('empty');
            return;
        }

        // Render Cards
        notesGrid.innerHTML = '';
        filtered.forEach(item => {
            const card = createCardElement(item);
            notesGrid.appendChild(card);
        });

        showState('grid');
    }

    // 5. Build individual card DOM element
    function createCardElement(item) {
        const card = document.createElement('div');
        const typeClass = item.type.toLowerCase();
        card.className = `release-card type-${typeClass}`;
        card.id = item.id;

        // Render card inner content
        card.innerHTML = `
            <div>
                <div class="card-header">
                    <span class="card-date">${item.date}</span>
                    <span class="type-tag ${typeClass}">${item.type}</span>
                </div>
                <div class="card-content">
                    ${item.html}
                </div>
            </div>
            <div class="card-actions">
                <button class="btn btn-twitter btn-card-tweet" title="Tweet about this update">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14" style="margin-right: 4px;">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                    Tweet
                </button>
                <div class="action-right">
                    <button class="icon-btn btn-copy-link" title="Copy link to this release note">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                        </svg>
                    </button>
                    <a href="${item.link}" target="_blank" rel="noopener noreferrer" class="icon-btn btn-external-link" title="View original documentation">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                            <polyline points="15 3 21 3 21 9"></polyline>
                            <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                    </a>
                </div>
            </div>
        `;

        // Event listeners for actions on the card
        card.querySelector('.btn-card-tweet').addEventListener('click', () => openTweetModal(item));
        card.querySelector('.btn-copy-link').addEventListener('click', () => copyToClipboard(item.link));

        return card;
    }

    // 6. Copy link to clipboard
    function copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            showToast('Link copied to clipboard!', 'info');
        }).catch(err => {
            console.error('Could not copy text: ', err);
            showToast('Failed to copy link', 'warning');
        });
    }

    // 7. Toast Notifications popup creator
    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let iconMarkup = '';
        if (type === 'success') {
            iconMarkup = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
        } else if (type === 'warning') {
            iconMarkup = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
        } else {
            iconMarkup = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
        }

        toast.innerHTML = `
            ${iconMarkup}
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        // Auto remove toast
        setTimeout(() => {
            toast.classList.add('fade-out');
            toast.addEventListener('animationend', () => {
                toast.remove();
            });
        }, 4000);
    }

    // 8. Filter Chips Interaction
    filterChips.forEach(chip => {
        chip.addEventListener('click', () => {
            filterChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            activeFilter = chip.getAttribute('data-filter');
            filterAndRender();
        });
    });

    // 9. Search box interaction
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        if (searchQuery.length > 0) {
            clearSearchBtn.style.display = 'flex';
        } else {
            clearSearchBtn.style.display = 'none';
        }
        filterAndRender();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        searchInput.focus();
        filterAndRender();
    });

    // Press '/' to focus search input
    document.addEventListener('keydown', (e) => {
        if (e.key === '/' && document.activeElement !== searchInput && document.activeElement.tagName !== 'TEXTAREA') {
            e.preventDefault();
            searchInput.focus();
        }
    });

    // 10. Refresh and Retry Handlers
    refreshBtn.addEventListener('click', () => fetchReleases(true));
    retryBtn.addEventListener('click', () => fetchReleases(true));
    
    clearFiltersBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        activeFilter = 'all';
        filterChips.forEach(c => c.classList.remove('active'));
        document.querySelector('.filter-chip[data-filter="all"]').classList.add('active');
        filterAndRender();
    });

    // 11. Tweet Modal Logic
    function openTweetModal(item) {
        selectedItem = item;
        
        // Set preview block
        previewUpdateTag.textContent = item.type;
        previewUpdateTag.className = `preview-tag type-tag ${item.type.toLowerCase()}`;
        previewUpdateDate.textContent = item.date;
        previewUpdateText.textContent = item.text;
        
        // Prepare pre-populated Tweet draft content
        const maxTextLen = 130; // Limit note text to fit character count easily
        let truncatedText = item.text;
        if (truncatedText.length > maxTextLen) {
            truncatedText = truncatedText.substring(0, maxTextLen) + '...';
        }
        
        // Structure tweet template
        const tweetText = `📢 BigQuery Update (${item.date})\n\n[${item.type}] ${truncatedText}\n\nRead details: ${item.link}\n\n#BigQuery #GCP`;
        
        tweetTextarea.value = tweetText;
        updateCharCount();
        
        tweetModal.style.display = 'flex';
        tweetTextarea.focus();
        
        // Set cursor to start of text area for easy modification
        tweetTextarea.setSelectionRange(0, 0);
    }

    function closeTweetModal() {
        tweetModal.style.display = 'none';
        selectedItem = null;
    }

    function updateCharCount() {
        const text = tweetTextarea.value;
        const remaining = 280 - text.length;
        charCountText.textContent = remaining;
        
        // Circular progress ring updates
        const circleCircumference = 2 * Math.PI * 15; // 94.24
        const percentage = Math.min(Math.max(text.length / 280, 0), 1);
        const strokeDashoffset = circleCircumference - (percentage * circleCircumference);
        
        charProgressBar.style.strokeDashoffset = strokeDashoffset;
        
        // Change colors and manage button state based on remaining characters
        if (remaining < 0) {
            charProgressBar.style.stroke = '#ef4444'; // Red
            charCountText.style.color = '#ef4444';
            sendTweetBtn.disabled = true;
            sendTweetBtn.style.opacity = '0.5';
        } else if (remaining <= 20) {
            charProgressBar.style.stroke = '#f59e0b'; // Orange
            charCountText.style.color = '#f59e0b';
            sendTweetBtn.disabled = false;
            sendTweetBtn.style.opacity = '1';
        } else {
            charProgressBar.style.stroke = '#3b82f6'; // Blue
            charCountText.style.color = '#94a3b8';
            sendTweetBtn.disabled = text.length === 0;
            sendTweetBtn.style.opacity = text.length === 0 ? '0.5' : '1';
        }
    }

    // Modal Action listeners
    closeModalBtn.addEventListener('click', closeTweetModal);
    cancelTweetBtn.addEventListener('click', closeTweetModal);
    
    // Close modal if clicked outside card
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });

    tweetTextarea.addEventListener('input', updateCharCount);

    // Hashtags chip click inserts tag
    hashtagChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const tag = chip.getAttribute('data-tag');
            const currentText = tweetTextarea.value;
            
            // Check if tag is already there
            if (currentText.includes(tag)) {
                showToast('Hashtag already added', 'info');
                return;
            }
            
            // Append tag with space
            if (currentText.endsWith(' ') || currentText.endsWith('\n')) {
                tweetTextarea.value = currentText + tag;
            } else {
                tweetTextarea.value = currentText + ' ' + tag;
            }
            
            updateCharCount();
            tweetTextarea.focus();
        });
    });

    // Launch tweet intent on Twitter/X
    sendTweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        if (text.length > 280) {
            showToast('Tweet is too long! Limit is 280 characters.', 'warning');
            return;
        }
        
        const encodedText = encodeURIComponent(text);
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodedText}`;
        
        // Open in a new tab/window
        window.open(twitterUrl, '_blank', 'noopener,noreferrer');
        
        closeTweetModal();
        showToast('Redirected to Twitter to publish!', 'success');
    });

    // Initial load
    fetchReleases(false);
});
