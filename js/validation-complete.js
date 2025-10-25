/* 8-Ball Challenge Ladder — Complete Validation Module */
(function(){
  'use strict';

  // Configuration constants
  const CONFIG = {
    VALIDATION: {
      MAX_FILE_SIZE: 1024 * 1024, // 1MB
      ALLOWED_FILE_TYPES: ['.json', '.csv']
    }
  };

  // ---- Form Validation Functions ----
  function validateEmail(email) {
    if (!email || email.trim() === '') return true; // Allow empty emails
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email.trim());
  }

  function validatePhone(phone) {
    if (!phone || phone.trim() === '') return true; // Allow empty phones
    const phoneRegex = /^[\d\s\-\(\)\+\.]{10,}$/;
    const digitsOnly = phone.replace(/\D/g, '');
    return phoneRegex.test(phone.trim()) && digitsOnly.length >= 10;
  }

  function showValidationError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    
    // Remove existing error styling
    field.style.borderColor = '';
    
    // Add error styling
    field.style.borderColor = '#dc2626';
    field.style.borderWidth = '2px';
    
    // Show error message
    let errorDiv = field.parentNode.querySelector('.validation-error');
    if (!errorDiv) {
      errorDiv = document.createElement('div');
      errorDiv.className = 'validation-error';
      errorDiv.style.color = '#dc2626';
      errorDiv.style.fontSize = '14px';
      errorDiv.style.marginTop = '4px';
      field.parentNode.appendChild(errorDiv);
    }
    errorDiv.textContent = message;
    
    // Focus the field
    field.focus();
  }

  function clearValidationError(fieldId) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    
    field.style.borderColor = '';
    field.style.borderWidth = '';
    
    const errorDiv = field.parentNode.querySelector('.validation-error');
    if (errorDiv) {
      errorDiv.remove();
    }
  }

  function validateFileUpload(file) {
    if (!file) {
      throw new Error('No file selected');
    }
    
    if (file.size > CONFIG.VALIDATION.MAX_FILE_SIZE) {
      throw new Error(`File too large. Maximum size is ${CONFIG.VALIDATION.MAX_FILE_SIZE / 1024 / 1024}MB`);
    }
    
    const hasValidExtension = CONFIG.VALIDATION.ALLOWED_FILE_TYPES.some(ext => 
      file.name.toLowerCase().endsWith(ext)
    );
    
    if (!hasValidExtension) {
      throw new Error(`Invalid file type. Allowed types: ${CONFIG.VALIDATION.ALLOWED_FILE_TYPES.join(', ')}`);
    }
    
    return true;
  }

  function validateChallengeData(challengerRid, defenderRid) {
    if (!challengerRid || !defenderRid) {
      throw new Error('Both challenger and defender must be selected');
    }
    
    if (challengerRid === defenderRid) {
      throw new Error('Challenger and defender must be different players');
    }
    
    return true;
  }

  function showUserMessage(message, type = 'info') {
    // Create or update a message element
    let messageEl = document.getElementById('user-message');
    if (!messageEl) {
      messageEl = document.createElement('div');
      messageEl.id = 'user-message';
      messageEl.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 16px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 1000;
        max-width: 300px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        transition: all 0.3s ease;
      `;
      document.body.appendChild(messageEl);
    }
    
    // Set message type styling
    const colors = {
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#3b82f6'
    };
    
    messageEl.style.backgroundColor = colors[type] || colors.info;
    messageEl.textContent = message;
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
      if (messageEl && messageEl.parentNode) {
        messageEl.parentNode.removeChild(messageEl);
      }
    }, 5000);
  }

  // ---- Export validation functions to global scope ----
  window.Validation = {
    validateEmail,
    validatePhone,
    showValidationError,
    clearValidationError,
    validateFileUpload,
    validateChallengeData,
    showUserMessage
  };

})();

