/**
 * BilliardBoard.com - Homepage JavaScript
 * Live leaderboard integration and interactive features
 */

class BilliardBoardHomepage {
    constructor() {
        this.apiBase = 'api/endpoints';
        this.refreshInterval = 30000; // 30 seconds
        this.currentLadder = 'all';
        this.isLoading = false;
        
        this.init();
    }

    init() {
        this.setupNavigation();
        this.setupScrollEffects();
        this.setupAnimations();
        this.loadLeaderboard();
        this.setupFilters();
        this.startAutoRefresh();
        this.setupStats();
    }

    // Navigation
    setupNavigation() {
        const mobileToggle = document.querySelector('.mobile-menu-toggle');
        const mobileMenu = document.querySelector('.mobile-menu');
        
        if (mobileToggle && mobileMenu) {
            mobileToggle.addEventListener('click', () => {
                mobileMenu.classList.toggle('active');
                const menuIcon = mobileToggle.querySelector('.menu-icon');
                menuIcon.textContent = mobileMenu.classList.contains('active') ? '✕' : '☰';
            });
            
            // Close mobile menu when clicking on links
            const mobileLinks = mobileMenu.querySelectorAll('a');
            mobileLinks.forEach(link => {
                link.addEventListener('click', () => {
                    mobileMenu.classList.remove('active');
                    const menuIcon = mobileToggle.querySelector('.menu-icon');
                    menuIcon.textContent = '☰';
                });
            });
            
            // Close mobile menu when clicking outside
            document.addEventListener('click', (e) => {
                if (!mobileToggle.contains(e.target) && !mobileMenu.contains(e.target)) {
                    mobileMenu.classList.remove('active');
                    const menuIcon = mobileToggle.querySelector('.menu-icon');
                    menuIcon.textContent = '☰';
                }
            });
        }
        
        // Smooth scrolling for navigation links
        const navLinks = document.querySelectorAll('a[href^="#"]');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = link.getAttribute('href');
                const targetElement = document.querySelector(targetId);
                
                if (targetElement) {
                    targetElement.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });
    }

    // Scroll effects
    setupScrollEffects() {
        let ticking = false;
        
        const updateScrollProgress = () => {
            const scrollTop = window.pageYOffset;
            const docHeight = document.body.scrollHeight - window.innerHeight;
            const scrollPercent = (scrollTop / docHeight) * 100;
            
            // Update navbar background
            const navbar = document.querySelector('.navbar');
            if (navbar) {
                if (scrollTop > 50) {
                    navbar.style.background = 'rgba(255, 255, 255, 0.98)';
                    navbar.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.1)';
                } else {
                    navbar.style.background = 'rgba(255, 255, 255, 0.95)';
                    navbar.style.boxShadow = 'none';
                }
            }
            
            ticking = false;
        };
        
        const requestTick = () => {
            if (!ticking) {
                requestAnimationFrame(updateScrollProgress);
                ticking = true;
            }
        };
        
        window.addEventListener('scroll', requestTick);
    }

    // Animations
    setupAnimations() {
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-fade-up');
                    observer.unobserve(entry.target);
                }
            });
        }, observerOptions);

        // Observe elements for animations
        const animatedElements = document.querySelectorAll('.feature-card, .step-item, .pricing-card');
        animatedElements.forEach((el, index) => {
            el.style.animationDelay = `${index * 0.1}s`;
            observer.observe(el);
        });
        
        // Button hover effects
        const buttons = document.querySelectorAll('.btn');
        buttons.forEach(button => {
            button.addEventListener('mouseenter', function() {
                this.style.transform = 'translateY(-1px)';
            });
            
            button.addEventListener('mouseleave', function() {
                this.style.transform = 'translateY(0)';
            });
        });
        
        // Card hover effects
        const cards = document.querySelectorAll('.feature-card, .pricing-card');
        cards.forEach(card => {
            card.addEventListener('mouseenter', function() {
                this.style.transform = 'translateY(-8px)';
            });
            
            card.addEventListener('mouseleave', function() {
                this.style.transform = 'translateY(0)';
            });
        });
    }

    // Live leaderboard
    async loadLeaderboard() {
        if (this.isLoading) return;
        
        this.isLoading = true;
        this.showLoadingState();

        try {
            const response = await fetch(`${this.apiBase}/players.php?ladder=${this.currentLadder}`);
            const data = await response.json();
            
            if (data.players) {
                this.renderLeaderboard(data.players);
                this.updateStats(data.players);
            } else {
                this.showError('Failed to load leaderboard data');
            }
        } catch (error) {
            console.error('Error loading leaderboard:', error);
            this.showError('Unable to connect to server');
        } finally {
            this.isLoading = false;
        }
    }

    renderLeaderboard(players) {
        const container = document.getElementById('leaderboardList');
        const previewContainer = document.getElementById('leaderboardPreview');
        
        if (!container) return;

        // Sort players by rank and points
        const sortedPlayers = players.sort((a, b) => {
            if (a.rank !== b.rank) return a.rank - b.rank;
            return b.points - a.points;
        });

        // Render main leaderboard
        container.innerHTML = sortedPlayers.slice(0, 20).map((player, index) => `
            <div class="leaderboard-item ${index < 3 ? 'podium' : ''}">
                <div class="rank-col">
                    <span class="rank-number">${player.rank || index + 1}</span>
                    ${index < 3 ? '<span class="podium-icon">🏆</span>' : ''}
                </div>
                <div class="player-col">
                    <div class="player-name">${this.escapeHtml(player.name)}</div>
                    <div class="player-ladder">${player.ladder_name || 'Main Ladder'}</div>
                </div>
                <div class="points-col">
                    <span class="points-value">${player.points || 0}</span>
                    <span class="points-label">pts</span>
                </div>
                <div class="wins-col">
                    <span class="wins-value">${player.wins_m || 0}</span>
                    <span class="wins-separator">/</span>
                    <span class="losses-value">${player.losses_m || 0}</span>
                </div>
                <div class="ladder-col">
                    <span class="ladder-badge">${player.ladder_name || 'Main'}</span>
                </div>
            </div>
        `).join('');

        // Render competition feed
        if (previewContainer) {
            previewContainer.innerHTML = sortedPlayers.slice(0, 5).map((player, index) => `
                <div class="competition-item">
                    <div class="competition-rank">${player.rank || index + 1}</div>
                    <div class="competition-name">${this.escapeHtml(player.name)}</div>
                    <div class="competition-points">${player.points || 0} pts</div>
                </div>
            `).join('');
        }
    }

    updateStats(players) {
        const totalPlayers = players.length;
        const totalMatches = players.reduce((sum, player) => 
            (player.wins_m || 0) + (player.losses_m || 0), 0);
        const totalLadders = new Set(players.map(p => p.ladder_name)).size;

        // Update hero stats
        this.animateNumber(document.getElementById('totalPlayers'), totalPlayers);
        this.animateNumber(document.getElementById('totalLadders'), totalLadders);
        this.animateNumber(document.getElementById('totalMatches'), totalMatches);
    }

    animateNumber(element, targetNumber) {
        if (!element) return;
        
        const startNumber = parseInt(element.textContent) || 0;
        const duration = 1000;
        const startTime = performance.now();

        const updateNumber = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const easeOutQuart = 1 - Math.pow(1 - progress, 4);
            const currentNumber = Math.floor(startNumber + (targetNumber - startNumber) * easeOutQuart);
            
            element.textContent = currentNumber;

            if (progress < 1) {
                requestAnimationFrame(updateNumber);
            }
        };

        requestAnimationFrame(updateNumber);
    }

    setupFilters() {
        const filterButtons = document.querySelectorAll('.filter-btn');
        
        filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                // Update active state
                filterButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                
                // Update current ladder
                this.currentLadder = button.dataset.ladder;
                
                // Reload leaderboard
                this.loadLeaderboard();
            });
        });
    }

    startAutoRefresh() {
        setInterval(() => {
            this.loadLeaderboard();
        }, this.refreshInterval);
    }

    setupStats() {
        // Add real-time indicators
        const statusDots = document.querySelectorAll('.status-dot');
        statusDots.forEach(dot => {
            dot.style.animation = 'pulse 2s infinite';
        });
    }

    showLoadingState() {
        const container = document.getElementById('leaderboardList');
        const previewContainer = document.getElementById('leaderboardPreview');
        
        if (container) {
            container.innerHTML = `
                <div class="loading-state">
                    <div class="loading-spinner"></div>
                    <p>Loading leaderboard...</p>
                </div>
            `;
        }
        
        if (previewContainer) {
            previewContainer.innerHTML = `
                <div class="loading-state">
                    <div class="loading-spinner"></div>
                    <p>Loading...</p>
                </div>
            `;
        }
    }

    showError(message) {
        const container = document.getElementById('leaderboardList');
        const previewContainer = document.getElementById('leaderboardPreview');
        
        if (container) {
            container.innerHTML = `
                <div class="error-state">
                    <div class="error-icon">⚠️</div>
                    <p>${message}</p>
                    <button class="retry-btn" onclick="homepage.loadLeaderboard()">Retry</button>
                </div>
            `;
        }
        
        if (previewContainer) {
            previewContainer.innerHTML = `
                <div class="error-state">
                    <div class="error-icon">⚠️</div>
                    <p>${message}</p>
                </div>
            `;
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.homepage = new BilliardBoardHomepage();
    
    // Console welcome message
    console.log('%c🎱 Welcome to BilliardBoard!', 'color: #2563eb; font-size: 20px; font-weight: bold;');
    console.log('%cProfessional Pool Ladder Management', 'color: #64748b; font-size: 14px;');
});
