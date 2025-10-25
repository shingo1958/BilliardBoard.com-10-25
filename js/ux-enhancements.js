/**
 * BilliardBoard UX Enhancements
 * Comprehensive user experience improvements
 */

class UXEnhancer {
    constructor() {
        this.loadingStates = new Map();
        this.notifications = [];
        this.init();
    }

    init() {
        this.setupLoadingIndicators();
        this.setupFormValidation();
        this.setupNotifications();
        this.setupKeyboardShortcuts();
        this.setupButtonStates();
        this.setupProgressBars();
    }

    // ===== LOADING INDICATORS =====
    setupLoadingIndicators() {
        // Intercept fetch requests to show loading states
        const originalFetch = window.fetch;
        window.fetch = async (...args) => {
            const url = args[0];
            const options = args[1] || {};
            
            // Show loading indicator
            this.showLoading(url);
            
            try {
                const response = await originalFetch(...args);
                this.hideLoading(url);
                return response;
            } catch (error) {
                this.hideLoading(url);
                throw error;
            }
        };
    }

    showLoading(identifier) {
        const loadingId = this.generateId(identifier);
        this.loadingStates.set(loadingId, true);
        
        // Create loading overlay
        const overlay = document.createElement('div');
        overlay.id = `loading-${loadingId}`;
        overlay.className = 'ux-loading-overlay';
        overlay.innerHTML = `
            <div class="ux-loading-spinner">
                <div class="spinner"></div>
                <div class="loading-text">Loading...</div>
            </div>
        `;
        
        document.body.appendChild(overlay);
        
        // Add loading class to relevant buttons
        this.addLoadingToButtons(identifier);
    }

    hideLoading(identifier) {
        const loadingId = this.generateId(identifier);
        this.loadingStates.set(loadingId, false);
        
        // Remove loading overlay
        const overlay = document.getElementById(`loading-${loadingId}`);
        if (overlay) {
            overlay.remove();
        }
        
        // Remove loading class from buttons
        this.removeLoadingFromButtons(identifier);
    }

    addLoadingToButtons(identifier) {
        const buttons = document.querySelectorAll('button[data-loading]');
        buttons.forEach(button => {
            if (button.dataset.loading === identifier || identifier.includes(button.dataset.loading)) {
                button.classList.add('loading');
                button.disabled = true;
                const originalText = button.textContent;
                button.dataset.originalText = originalText;
                button.innerHTML = '<span class="spinner-small"></span> Loading...';
            }
        });
    }

    removeLoadingFromButtons(identifier) {
        const buttons = document.querySelectorAll('button[data-loading]');
        buttons.forEach(button => {
            if (button.dataset.loading === identifier || identifier.includes(button.dataset.loading)) {
                button.classList.remove('loading');
                button.disabled = false;
                if (button.dataset.originalText) {
                    button.textContent = button.dataset.originalText;
                }
            }
        });
    }

    // ===== FORM VALIDATION =====
    setupFormValidation() {
        // Real-time email validation
        document.addEventListener('input', (e) => {
            if (e.target.type === 'email') {
                this.validateEmail(e.target);
            }
            if (e.target.type === 'tel') {
                this.formatPhoneNumber(e.target);
            }
        });

        // Form submission validation
        document.addEventListener('submit', (e) => {
            const form = e.target;
            if (form.classList.contains('ux-validate')) {
                if (!this.validateForm(form)) {
                    e.preventDefault();
                }
            }
        });
    }

    validateEmail(input) {
        const email = input.value;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const isValid = emailRegex.test(email);
        
        this.updateFieldValidation(input, isValid, 'Please enter a valid email address');
        return isValid;
    }

    formatPhoneNumber(input) {
        let value = input.value.replace(/\D/g, '');
        if (value.length >= 6) {
            value = value.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3');
        }
        input.value = value;
    }

    validateForm(form) {
        let isValid = true;
        const requiredFields = form.querySelectorAll('[required]');
        
        requiredFields.forEach(field => {
            if (!field.value.trim()) {
                this.updateFieldValidation(field, false, 'This field is required');
                isValid = false;
            } else {
                this.updateFieldValidation(field, true);
            }
        });
        
        return isValid;
    }

    updateFieldValidation(field, isValid, message = '') {
        const container = field.closest('.form-group') || field.parentElement;
        
        // Remove existing validation classes
        container.classList.remove('has-error', 'has-success');
        
        // Remove existing error message
        const existingError = container.querySelector('.error-message');
        if (existingError) {
            existingError.remove();
        }
        
        if (isValid) {
            container.classList.add('has-success');
        } else {
            container.classList.add('has-error');
            if (message) {
                const errorDiv = document.createElement('div');
                errorDiv.className = 'error-message';
                errorDiv.textContent = message;
                container.appendChild(errorDiv);
            }
        }
    }

    // ===== NOTIFICATIONS =====
    setupNotifications() {
        // Create notification container
        const container = document.createElement('div');
        container.id = 'ux-notifications';
        container.className = 'ux-notifications-container';
        document.body.appendChild(container);
    }

    showNotification(message, type = 'info', duration = 5000) {
        const notification = document.createElement('div');
        notification.className = `ux-notification ux-notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-icon">${this.getNotificationIcon(type)}</span>
                <span class="notification-message">${message}</span>
                <button class="notification-close" onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
        `;
        
        const container = document.getElementById('ux-notifications');
        container.appendChild(notification);
        
        // Auto-remove after duration
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, duration);
        
        return notification;
    }

    getNotificationIcon(type) {
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };
        return icons[type] || icons.info;
    }

    // ===== KEYBOARD SHORTCUTS =====
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + S for save
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                this.triggerSave();
            }
            
            // Escape to close modals
            if (e.key === 'Escape') {
                this.closeModals();
            }
            
            // Enter to submit forms
            if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
                const form = e.target.closest('form');
                if (form && form.classList.contains('ux-enter-submit')) {
                    form.submit();
                }
            }
        });
    }

    triggerSave() {
        const saveButton = document.querySelector('button[type="submit"], button[data-action="save"]');
        if (saveButton && !saveButton.disabled) {
            saveButton.click();
            this.showNotification('Saving...', 'info', 2000);
        }
    }

    closeModals() {
        const modals = document.querySelectorAll('.modal, .ux-modal');
        modals.forEach(modal => {
            if (modal.style.display !== 'none') {
                modal.style.display = 'none';
            }
        });
    }

    // ===== BUTTON STATES =====
    setupButtonStates() {
        // Add loading states to buttons
        document.addEventListener('click', (e) => {
            if (e.target.tagName === 'BUTTON' && e.target.dataset.loading) {
                this.setButtonLoading(e.target, true);
            }
        });
    }

    setButtonLoading(button, loading) {
        if (loading) {
            button.classList.add('loading');
            button.disabled = true;
            const originalText = button.textContent;
            button.dataset.originalText = originalText;
            button.innerHTML = '<span class="spinner-small"></span> Loading...';
        } else {
            button.classList.remove('loading');
            button.disabled = false;
            if (button.dataset.originalText) {
                button.textContent = button.dataset.originalText;
            }
        }
    }

    // ===== PROGRESS BARS =====
    setupProgressBars() {
        // Add progress tracking for long operations
        this.progressBars = new Map();
    }

    showProgress(identifier, total = 100) {
        const progressId = `progress-${this.generateId(identifier)}`;
        const progressBar = document.createElement('div');
        progressBar.id = progressId;
        progressBar.className = 'ux-progress-bar';
        progressBar.innerHTML = `
            <div class="progress-container">
                <div class="progress-bar">
                    <div class="progress-fill" style="width: 0%"></div>
                </div>
                <div class="progress-text">0%</div>
            </div>
        `;
        
        document.body.appendChild(progressBar);
        this.progressBars.set(progressId, { current: 0, total });
        
        return progressId;
    }

    updateProgress(progressId, current) {
        const progress = this.progressBars.get(progressId);
        if (progress) {
            progress.current = current;
            const percentage = Math.round((current / progress.total) * 100);
            
            const fill = document.querySelector(`#${progressId} .progress-fill`);
            const text = document.querySelector(`#${progressId} .progress-text`);
            
            if (fill) fill.style.width = `${percentage}%`;
            if (text) text.textContent = `${percentage}%`;
        }
    }

    hideProgress(progressId) {
        const progressBar = document.getElementById(progressId);
        if (progressBar) {
            progressBar.remove();
            this.progressBars.delete(progressId);
        }
    }

    // ===== UTILITY METHODS =====
    generateId(identifier) {
        return identifier.toString().replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
    }

    // ===== PUBLIC API =====
    showSuccess(message, duration = 5000) {
        return this.showNotification(message, 'success', duration);
    }

    showError(message, duration = 8000) {
        return this.showNotification(message, 'error', duration);
    }

    showWarning(message, duration = 6000) {
        return this.showNotification(message, 'warning', duration);
    }

    showInfo(message, duration = 5000) {
        return this.showNotification(message, 'info', duration);
    }
}

// Initialize UX enhancements when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.UX = new UXEnhancer();
    
    // Add global notification methods
    window.showSuccess = (message, duration) => window.UX.showSuccess(message, duration);
    window.showError = (message, duration) => window.UX.showError(message, duration);
    window.showWarning = (message, duration) => window.UX.showWarning(message, duration);
    window.showInfo = (message, duration) => window.UX.showInfo(message, duration);
});


