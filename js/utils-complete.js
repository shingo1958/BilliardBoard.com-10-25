/* 8-Ball Challenge Ladder — Complete Utils Module */
(function(){
  'use strict';

  // Configuration constants
  const CONFIG = {
    UI: {
      DEBOUNCE_DELAY: 300,
      LOADING_TIMEOUT: 5000
    }
  };

  // ---- Utility Functions ----
  function toSlug(s){
    s = String(s||'').toLowerCase();
    s = s.replace(/[^a-z0-9]+/g,'-');
    s = s.replace(/(^-|-$)/g,'');
    return s || 'default';
  }

  function slugifySimple(s){
    return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'') || 'default';
  }

  function makeDummyEmail(name, org){
    return `${slugifySimple(name)}@${slugifySimple(org)}.local`;
  }

  function normalizeEmail(e){ 
    return String(e||'').trim().toLowerCase(); 
  }

  function findOrgByEmail(email){
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail) return null;
    
    // Check if email contains organization info
    const parts = normalizedEmail.split('@');
    if (parts.length === 2) {
      const domain = parts[1];
      if (domain.includes('.')) {
        return domain.split('.')[0];
      }
    }
    return null;
  }

  function resolveEmailFromQueryOrStorage(){
    const urlParams = new URLSearchParams(window.location.search);
    const emailFromQuery = urlParams.get('email');
    if (emailFromQuery) return emailFromQuery;
    
    return localStorage.getItem('user_email') || '';
  }

  function slugifyOrg(s){
    return slugifySimple(s);
  }

  function resolveOrgFromQueryOrStorage(){
    const urlParams = new URLSearchParams(window.location.search);
    const orgFromQuery = urlParams.get('org') || urlParams.get('ladder');
    if (orgFromQuery) return orgFromQuery;
    
    return localStorage.getItem('current_org') || '__ALL__';
  }

  function escapeHtml(s){
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function download(filename, text){
    const blob = new Blob([text], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(()=>{ URL.revokeObjectURL(url); a.remove(); }, 0);
  }

  function showEmailTooltip(email, button) {
    if (!email) return;
    
    const tooltip = document.createElement('div');
    tooltip.className = 'email-tooltip';
    tooltip.textContent = email;
    tooltip.style.cssText = `
      position: absolute;
      background: #333;
      color: white;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      z-index: 1000;
      pointer-events: none;
    `;
    
    document.body.appendChild(tooltip);
    
    const rect = button.getBoundingClientRect();
    tooltip.style.left = rect.left + 'px';
    tooltip.style.top = (rect.bottom + 5) + 'px';
    
    setTimeout(() => {
      if (tooltip.parentNode) {
        tooltip.parentNode.removeChild(tooltip);
      }
    }, 2000);
  }

  function showLoadingState(element, message = 'Loading...') {
    if (!element) return;
    
    const originalContent = element.innerHTML;
    element.dataset.originalContent = originalContent;
    element.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px; padding: 8px;">
        <div style="width: 16px; height: 16px; border: 2px solid #f3f3f3; border-top: 2px solid #3498db; border-radius: 50%; animation: spin 1s linear infinite;"></div>
        <span>${message}</span>
      </div>
    `;
    element.disabled = true;
  }

  function hideLoadingState(element) {
    if (!element) return;
    
    const originalContent = element.dataset.originalContent;
    if (originalContent) {
      element.innerHTML = originalContent;
      delete element.dataset.originalContent;
    }
    element.disabled = false;
  }

  // ---- Persistence Functions ----
  function defaultState(){
    return {
      players: {},
      ladders: [],
      challenges: [],
      matches: []
    };
  }

  function migratePlayers(){
    try {
      const stored = localStorage.getItem('ebl_players_v1');
      if (stored) {
        const data = JSON.parse(stored);
        if (data.players) {
          Object.values(data.players).forEach(p => {
            if (typeof p.wins_m !== 'number') p.wins_m = 0;
            if (typeof p.losses_m !== 'number') p.losses_m = 0;
            if (typeof p.forfeits !== 'number') p.forfeits = 0;
            if (typeof p.points !== 'number') p.points = 0;
            if (typeof p.matches !== 'number') p.matches = 0;
          });
          localStorage.setItem('ebl_players_v1', JSON.stringify(data));
        }
      }
    } catch (e) {
      console.warn('Migration failed:', e);
    }
  }

  // ---- Performance & Caching ----
  function cacheLadders(ladders) {
    try {
      localStorage.setItem('cached_ladders', JSON.stringify({
        data: ladders,
        timestamp: Date.now(),
        expires: Date.now() + (5 * 60 * 1000) // 5 minutes
      }));
    } catch (error) {
      console.warn('Failed to cache ladders:', error);
    }
  }
  
  function getCachedLadders() {
    try {
      const cached = localStorage.getItem('cached_ladders');
      if (cached) {
        const { data, expires } = JSON.parse(cached);
        if (Date.now() < expires) {
          return data;
        }
      }
    } catch (error) {
      console.warn('Failed to read cached ladders:', error);
    }
    return null;
  }

  function cachePlayers(ladderSlug, players) {
    try {
      localStorage.setItem(`cached_players_${ladderSlug}`, JSON.stringify({
        data: players,
        timestamp: Date.now(),
        expires: Date.now() + (2 * 60 * 1000) // 2 minutes
      }));
    } catch (error) {
      console.warn('Failed to cache players:', error);
    }
  }

  function getCachedPlayers(ladderSlug) {
    try {
      const cached = localStorage.getItem(`cached_players_${ladderSlug}`);
      if (cached) {
        const { data, expires } = JSON.parse(cached);
        if (Date.now() < expires) {
          return data;
        }
      }
    } catch (error) {
      console.warn('Failed to read cached players:', error);
    }
    return null;
  }

  // ---- UI State Persistence ----
  function saveUIState(state) {
    try {
      localStorage.setItem('ui_state', JSON.stringify(state));
    } catch (error) {
      console.warn('Failed to save UI state:', error);
    }
  }

  function getUIState() {
    try {
      const stored = localStorage.getItem('ui_state');
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.warn('Failed to read UI state:', error);
      return {};
    }
  }

  // ---- Form Draft Recovery ----
  function saveDraftForm(formType, formData) {
    try {
      localStorage.setItem(`draft_${formType}`, JSON.stringify(formData));
    } catch (error) {
      console.warn('Failed to save draft form:', error);
    }
  }

  function getDraftForm(formType) {
    try {
      const stored = localStorage.getItem(`draft_${formType}`);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.warn('Failed to read draft form:', error);
      return {};
    }
  }

  function clearDraftForm(formType) {
    try {
      localStorage.removeItem(`draft_${formType}`);
    } catch (error) {
      console.warn('Failed to clear draft form:', error);
    }
  }

  // ---- Export Functions ----
  function eblDownloadBlob(blob, filename){
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(()=>{ URL.revokeObjectURL(url); a.remove(); }, 0);
  }

  async function exportCSV(){
    try {
      if (!window.API || !window.API.getAllPlayers || !window.API.getAllLadders) {
        throw new Error('API functions not available');
      }
      
      const [players, ladders] = await Promise.all([
        window.API.getAllPlayers(),
        window.API.getAllLadders()
      ]);
      
      const playersArray = Object.values(players);
      const laddersArray = ladders;
      
      // Create CSV content
      let csvContent = 'Player Name,Email,Phone,Ladder,Status,Notes\n';
      
      playersArray.forEach(player => {
        const ladder = laddersArray.find(l => l.id == player.ladder_id);
        const ladderName = ladder ? ladder.name : 'Unknown';
        
        csvContent += `"${player.name || ''}","${player.email || ''}","${player.phone || ''}","${ladderName}","${player.status || 'active'}","${player.notes || ''}"\n`;
      });
      
      // Download CSV
      const blob = new Blob([csvContent], { type: 'text/csv' });
      eblDownloadBlob(blob, 'billiardboard-players.csv');
      
      if (window.Validation && window.Validation.showUserMessage) {
        window.Validation.showUserMessage('CSV exported successfully!', 'success');
      }
    } catch (error) {
      console.error('Error exporting CSV:', error);
      if (window.Validation && window.Validation.showUserMessage) {
        window.Validation.showUserMessage('Error exporting CSV. Please try again.', 'error');
      }
    }
  }

  // Add CSS for loading spinner
  const style = document.createElement('style');
  style.textContent = `
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(style);

  // ---- Export utility functions to global scope ----
  window.Utils = {
    toSlug,
    slugifySimple,
    makeDummyEmail,
    normalizeEmail,
    findOrgByEmail,
    resolveEmailFromQueryOrStorage,
    slugifyOrg,
    resolveOrgFromQueryOrStorage,
    escapeHtml,
    download,
    showEmailTooltip,
    showLoadingState,
    hideLoadingState,
    defaultState,
    migratePlayers,
    cacheLadders,
    getCachedLadders,
    cachePlayers,
    getCachedPlayers,
    saveUIState,
    getUIState,
    saveDraftForm,
    getDraftForm,
    clearDraftForm,
    eblDownloadBlob,
    exportCSV,
    
    // Loading state management functions
    showLoading,
    hideLoading,
    showEmptyState,
    hideEmptyState,
    showTableContent,
    
    // Accessibility functions
    updateAriaExpanded
  };

  // ---- Loading State Management Functions ----
  function showLoading(elementId) {
    const loadingElement = document.getElementById(elementId);
    if (loadingElement) {
      loadingElement.style.display = 'flex';
    }
  }

  function hideLoading(elementId) {
    const loadingElement = document.getElementById(elementId);
    if (loadingElement) {
      loadingElement.style.display = 'none';
    }
  }

  function showEmptyState(elementId) {
    const emptyElement = document.getElementById(elementId);
    if (emptyElement) {
      emptyElement.style.display = 'block';
    }
  }

  function hideEmptyState(elementId) {
    const emptyElement = document.getElementById(elementId);
    if (emptyElement) {
      emptyElement.style.display = 'none';
    }
  }

  // Enhanced table management
  function showTableContent(tableId, hasData) {
    const table = document.querySelector(`#${tableId} .table-responsive`);
    const emptyState = document.getElementById(`${tableId}-empty`);
    
    if (table) {
      table.style.display = hasData ? 'block' : 'none';
    }
    
    if (emptyState) {
      emptyState.style.display = hasData ? 'none' : 'block';
    }
  }

  // ---- Accessibility Functions ----
  function updateAriaExpanded(sectionId, isExpanded) {
    const toggle = document.querySelector(`[aria-controls="${sectionId}"]`);
    if (toggle) {
      toggle.setAttribute('aria-expanded', isExpanded.toString());
    }
  }

})();
