/* 8-Ball Challenge Ladder — Standalone (Admin) — SYNTAX-CLEAN */
(function(){
  'use strict';

  // ---- Email Masking Function ----
  function maskEmail(email) {
    if (!email || !email.includes('@')) return email || '';
    const [local, domain] = email.split('@');
    if (local.length <= 1) return email;
    return local.charAt(0) + '***@' + domain;
  }

  // ---- Remote API helpers (PHP endpoints) ----
  const API_BASE = '/api';
  // Token authentication removed - now using session-based authentication with cookies
  async function apiGet(path) {
    const r = await fetch(`${API_BASE}/${path}`, {
      method: 'GET',
      credentials: 'include', // Include session cookies
      headers: {
        'Content-Type': 'application/json'
      }
    });
    if (!r.ok) throw new Error('GET ' + path + ' ' + r.status);
    return r.json();
  }
async function apiPost(path, body) {
  const url = `${API_BASE}/${path}`;
  
  const r = await fetch(url, {
    method: 'POST',
    credentials: 'include', // Include session cookies
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  
  if (!r.ok) {
    const errorText = await r.text();
    throw new Error('POST ' + path + ' ' + r.status + ': ' + errorText);
  }
  
  const responseData = await r.json();
  return responseData;
}
  function toSlug(s){
    s = String(s||'').toLowerCase();
    s = s.replace(/[^a-z0-9]+/g,'-');
    s = s.replace(/(^-|-$)/g,'');
    return s || 'default';
  }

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

// ---- API config (duplicate removed) ----
// const API_BASE = '/api'; // Already declared above
// Legacy token authentication removed - now using session-based authentication
// Legacy API functions removed - using new session-based authentication

async function apiGet2(path, params = {}) {
  const qs = new URLSearchParams(params);
  const url = `${API_BASE}/${path}?${qs}`;
  const r = await fetch(url, {
    method: 'GET',
    credentials: 'include', // Include session cookies
    headers: {
      'Content-Type': 'application/json'
    }
  });
  if (!r.ok) throw new Error(`${path} ${r.status}`);
  return r.json();
}

async function apiPost2(path, body) {
  const url = `${API_BASE}/${path}`;
  const r = await fetch(url, { 
    method: 'POST', 
    credentials: 'include', // Include session cookies
    headers: {'Content-Type':'application/json'}, 
    body: JSON.stringify(body) 
  });
  if (!r.ok) throw new Error(`${path} ${r.status}`);
  return r.json();
}

  // Support member mode via URL (?mode=member) or pre-set globals
  try {
    const _p = new URLSearchParams(location.search);
    if (_p.get('mode') === 'member') {
      window.EBL_IS_ADMIN = false;
      window.EBL_FRONTEND_ADMIN_TOOLS = false;
    }
  } catch(_) {}

  const $  = (sel) => document.querySelector(sel);

  // Configuration constants
  const CONFIG = {
    SCORING: {
      WIN_POINTS: 3,
      LOSS_POINTS: 1,
      FORFEIT_POINTS: 1
    },
    VALIDATION: {
      MAX_FILE_SIZE: 1024 * 1024, // 1MB
      ALLOWED_FILE_TYPES: ['.json', '.csv']
    },
    UI: {
      DEBOUNCE_DELAY: 300,
      LOADING_TIMEOUT: 5000
    }
  };

  const ADMIN_TOOLS = (typeof window!=='undefined' && typeof window.EBL_FRONTEND_ADMIN_TOOLS!=='undefined') ? !!window.EBL_FRONTEND_ADMIN_TOOLS : true;
  const IS_ADMIN    = (typeof window!=='undefined' && typeof window.EBL_IS_ADMIN!=='undefined') ? !!window.EBL_IS_ADMIN : true;
  const ALL_LADDERS_VALUE = '__ALL__';

  window.EBL_IS_ADMIN = IS_ADMIN;
  window.EBL_FRONTEND_ADMIN_TOOLS = ADMIN_TOOLS;

  // ---- Validation Functions ----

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
        transition: opacity 0.3s ease;
      `;
      document.body.appendChild(messageEl);
    }
    
    const colors = {
      info: '#3b82f6',
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444'
    };
    
    messageEl.style.backgroundColor = colors[type] || colors.info;
    messageEl.textContent = message;
    messageEl.style.opacity = '1';
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
      if (messageEl && messageEl.parentNode) {
        messageEl.style.opacity = '0';
        setTimeout(() => {
          if (messageEl && messageEl.parentNode) {
            messageEl.parentNode.removeChild(messageEl);
          }
        }, 300);
      }
    }, 3000);
  }

  function showEmailTooltip(email, button) {
    // Show email tooltip
    // Remove any existing tooltip
    const existingTooltip = document.getElementById('email-tooltip');
    if (existingTooltip) {
      existingTooltip.remove();
    }

    // Create tooltip
    const tooltip = document.createElement('div');
    tooltip.className = 'email-tooltip';
    tooltip.id = 'email-tooltip';
    tooltip.textContent = email;

    // Position tooltip near the button
    const buttonRect = button.getBoundingClientRect();
    
    // Center horizontally relative to button, position below it
    const leftPos = buttonRect.left + (buttonRect.width / 2);
    const topPos = buttonRect.bottom + 5;
    
    // Position tooltip
    
    tooltip.style.left = leftPos + 'px';
    tooltip.style.top = topPos + 'px';
    tooltip.style.transform = 'translateX(-50%)';

    // Add to page
    document.body.appendChild(tooltip);

    // Auto-remove after 3 seconds
    setTimeout(() => {
      if (tooltip && tooltip.parentNode) {
        tooltip.remove();
      }
    }, 3000);

    // Remove on click anywhere
    const clickHandler = () => {
      if (tooltip && tooltip.parentNode) {
        tooltip.remove();
      }
      document.removeEventListener('click', clickHandler);
    };
    setTimeout(() => document.addEventListener('click', clickHandler), 100);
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

  // Add CSS for loading spinner
  const style = document.createElement('style');
  style.textContent = `
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(style);

  // ---- No hardcoded ladders - all ladders are created through the admin interface ----
  const DEFAULT_LADDERS = [];
  // Dynamic player roster - no more hardcoded data!
  const PLAYERS_KEY = "ebl_players_v1";
  
  async function getAllPlayers() {
    try {
      console.log('Making API call to players.php?ladder=all...');
      const response = await Promise.race([
        apiGet('players.php?ladder=all'),
        new Promise((_, reject) => setTimeout(() => reject(new Error('API timeout')), 10000))
      ]);
      
      const players = response.players || [];
      console.log(`API returned ${players.length} players`);
      
      // Convert array to object with id as key for backward compatibility
      const playersObj = {};
      players.forEach(player => {
        playersObj[player.id] = player;
      });
      
      return playersObj;
    } catch (error) {
      console.error('Error loading players from database:', error);
      console.log('Returning empty object for players');
      return {};
    }
  }
  
  async function getPlayersForLadder(ladderName) {
    try {
      // Convert ladder name to slug for comparison
      const ladderSlug = toSlug(ladderName);
      
      // Check cache first
      const cached = getCachedPlayers(ladderSlug);
      if (cached) {
        return cached;
      }
      
      const allPlayers = await getAllPlayers();
      const players = Object.values(allPlayers).filter(player => 
        player.ladder === ladderSlug
      );
      
      // Cache the result
      cachePlayers(ladderSlug, players);
      
      return players;
    } catch (error) {
      console.error('Error getting players for ladder:', error);
      return [];
    }
  }
  
  async function getAllActivePlayers() {
    try {
      console.log('Fetching all active players...');
      const allPlayers = await getAllPlayers();
      
      // Since database doesn't have status field, return all players
      const activePlayers = Object.values(allPlayers);
      console.log(`Retrieved ${activePlayers.length} active players`);
      
      return activePlayers;
    } catch (error) {
      console.error('Error getting active players:', error);
      console.log('Returning empty array for active players');
      return [];
    }
  }
  
  // Initialize with empty roster - users will add players through admin interface
  let rosterAll = [];

  // ---- persistence ----
  const LS_KEY = "ebl_state_v1";
  function defaultState(){
    const boards = {};
    // No default boards - they will be created when ladders are added
    return { boards };
  }
  // Legacy localStorage state management removed - all data now uses database APIs

  // Legacy localStorage functions removed - all data now uses database APIs

  // ---- migration: ensure all numeric counters exist on saved players ----
  function migratePlayers(){
    try{
      const boards = db && db.boards || {};
      Object.keys(boards).forEach(org => {
      const b = boards[org] || {};
      boards[org] = b;
      if (!Array.isArray(b.players)) b.players = [];
      if (!Array.isArray(b.pending)) b.pending = [];
      if (!Array.isArray(b.completed)) b.completed = [];
      if (Array.isArray(b.players)){
        b.players.forEach(p => {
            if (typeof p.points  !== 'number') p.points  = +p.points  || 0;
            if (typeof p.matches !== 'number') p.matches = +p.matches || 0;
            if (typeof p.wins    !== 'number') p.wins    = +p.wins    || 0;
            if (typeof p.losses  !== 'number') p.losses  = +p.losses  || 0;
            if (typeof p.winsF   !== 'number') p.winsF   = +p.winsF   || 0;
            if (typeof p.lossesF !== 'number') p.lossesF = +p.lossesF || 0;
          });
        }
      });
      saveState(db);
    }catch(_){}
  }
  migratePlayers();

  // ---- UI state ----
  let currentOrg = ALL_LADDERS_VALUE;
  // getBoard() function removed - use database APIs instead

  // ---- utils ----
  // ---- data export/import helpers ----
  function download(filename, text){
    const blob = new Blob([text], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(()=>{ URL.revokeObjectURL(url); a.remove(); }, 0);
  }
  // Legacy exportJSON removed - use CSV export instead which uses database data
  // Legacy importJSONForCurrentOrg removed - use CSV import instead which uses database APIs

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
      localStorage.setItem('ui_state', JSON.stringify({
        collapsedSections: state.collapsedSections || {},
        selectedFilters: state.selectedFilters || {},
        lastRefresh: Date.now()
      }));
    } catch (error) {
      console.warn('Failed to save UI state:', error);
    }
  }
  
  function getUIState() {
    try {
      const state = localStorage.getItem('ui_state');
      return state ? JSON.parse(state) : {};
    } catch (error) {
      console.warn('Failed to read UI state:', error);
      return {};
    }
  }

  // ---- Form Draft Recovery ----
  function saveDraftForm(formType, formData) {
    try {
      localStorage.setItem(`draft_${formType}`, JSON.stringify({
        ...formData,
        timestamp: Date.now()
      }));
    } catch (error) {
      console.warn('Failed to save form draft:', error);
    }
  }
  
  function getDraftForm(formType) {
    try {
      const draft = localStorage.getItem(`draft_${formType}`);
      if (draft) {
        const { timestamp, ...data } = JSON.parse(draft);
        // Only return drafts less than 1 hour old
        if (Date.now() - timestamp < 60 * 60 * 1000) {
          return data;
        }
      }
    } catch (error) {
      console.warn('Failed to read form draft:', error);
    }
    return null;
  }
  
  function clearDraftForm(formType) {
    try {
      localStorage.removeItem(`draft_${formType}`);
    } catch (error) {
      console.warn('Failed to clear form draft:', error);
    }
  }

  // email helpers
  function slugifySimple(s){
    return String(s||'').toLowerCase().trim()
      .replace(/&/g,'and')
      .replace(/[^a-z0-9]+/g,'-')
      .replace(/^-+|-+$/g,'');
  }
  function makeDummyEmail(name, org){
    const n = slugifySimple(String(name||'').replace(/\./g,' ').replace(/\s+/g,'.'));
    const o = slugifySimple(org||'org');
    return (n||'member') + '@' + (o||'ladder') + '.example.com';
  }

  // ---- org utils ----
  // ---- email/org routing helpers ----
  function normalizeEmail(e){ return String(e||'').trim().toLowerCase(); }

  function findOrgByEmail(email){
    const e = normalizeEmail(email);
    if (!e) return null;
    const orgs = [];
    for (const org of orgs){
      const roster = getPlayersForLadder(org);
      for (const r of roster){
        // r.email may not exist in data; derive same way UI does
        const em = (r.email || makeDummyEmail(r.name, org) || '').toLowerCase();
        if (em === e) return org;
      }
    }
    return null;
  }

  function resolveEmailFromQueryOrStorage(){
    try {
      const p = new URLSearchParams(location.search);
      const fromQ = p.get('email');
      if (fromQ) return fromQ;
      const fromLS = localStorage.getItem('EBL_MEMBER_EMAIL');
      if (fromLS) return fromLS;
    } catch(_) {}
    return null;
  }

  function slugifyOrg(s){
    return String(s||'').toLowerCase().trim()
      .replace(/&/g,'and')
      .replace(/[^a-z0-9]+/g,'-')
      .replace(/^-+|-+$/g,'');
  }
  function resolveOrgFromQueryOrStorage(){
    try{
      const params = new URLSearchParams(location.search);
      const qOrg = params.get('ladder'); // slug or name - consistent with gateway files
      const fromDev = localStorage.getItem('EBL_DEV_MEMBER_ORG');
      const last = localStorage.getItem('EBL_LAST_ORG');
      
      // Populate list with actual ladder names from the data source
      const allLadders = getAllLadders();
      const list = Object.values(allLadders)
        .filter(ladder => !ladder.status || ladder.status === 'active')
        .map(ladder => ladder.name);
      
      const bySlug = new Map(list.map(o => [slugifyOrg(o), o]));
      const byName = new Set(list.map(o => String(o)));
      // prefer explicit query param
      if (qOrg){
        const decoded = qOrg;
        // exact name match
        if (byName.has(decoded)) return decoded;
        // slug match
        const byS = bySlug.get(slugifyOrg(decoded));
        if (byS) return byS;
      }
      // dev override
      if (fromDev){
        if (byName.has(fromDev)) return fromDev;
        const via = bySlug.get(slugifyOrg(fromDev)); if (via) return via;
      }
      // last picked
      if (last){
        if (byName.has(last)) return last;
        const via = bySlug.get(slugifyOrg(last)); if (via) return via;
      }
    }catch(_){}
    return null;
  }

  function escapeHtml(s){
    return String(s).replace(/[&<>\"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[m]));
  }

  // ---- API (local) ----
  async function api(action, data){
    await new Promise(r=>setTimeout(r, 10));

    // Remote-first: fetch current leaderboard from server
    // Removed duplicate ebl_get_state handler - using the correct one below
if (action === 'ebl_get_state'){
      if (data.org === ALL_LADDERS_VALUE){
        // Get all challenges and matches from database (with cache busting)
        const timestamp = Date.now();
        const challengesResponse = await apiGet(`challenges.php?ladder=all&_t=${timestamp}`);
        const matchesResponse = await apiGet(`matches.php?ladder=all&_t=${timestamp}`);
        
        const pending = challengesResponse.challenges || [];
        const completed = matchesResponse.matches || [];
        
        completed.sort((a,b)=>{
          const aDateRaw = new Date(a.recordedAtISO || a.createdAtISO || 0).getTime();
          const bDateRaw = new Date(b.recordedAtISO || b.createdAtISO || 0).getTime();
          const aDate = Number.isFinite(aDateRaw) ? aDateRaw : 0;
          const bDate = Number.isFinite(bDateRaw) ? bDateRaw : 0;
          return bDate - aDate;
        });
        return { players: [], pending, completed, roster: rosterAll };
      }
      
      // Get data for specific ladder from database (with cache busting)
      const ladderSlug = toSlug(data.org);
      const timestamp = Date.now();
      const challengesResponse = await apiGet(`challenges.php?ladder=${ladderSlug}&_t=${timestamp}`);
      const matchesResponse = await apiGet(`matches.php?ladder=${ladderSlug}&_t=${timestamp}`);
      
      const pending = challengesResponse.challenges || [];
      const completed = matchesResponse.matches || [];
      const roster = data.org && data.org !== ALL_LADDERS_VALUE ? await getPlayersForLadder(data.org) : await getAllActivePlayers();
      
      return { players: [], pending, completed, roster };
    }

    if (data.org === ALL_LADDERS_VALUE) throw new Error('Select a single ladder first.');

    if (action === 'ebl_create_challenge'){
      // Convert ladder name to slug for API
      const ladderSlug = toSlug(data.org);

      // Call database API to create challenge
      const response = await apiPost('challenges.php', {
        op: 'create',
        ladder: ladderSlug,
        challenger_id: parseInt(data.challengerRid),
        defender_id: parseInt(data.defenderRid),
        seed: !!data.seed
      });

      return { ok: true, id: response.id };
    }

    // ebl_move_player action removed - ranking is now automated based on match results

    if (action === 'ebl_remove_player'){
      // Use database API to remove player instead of localStorage
      const playerId = parseInt(data.rid);
      
      if (!playerId) {
        throw new Error('Invalid player ID');
      }
      
      try {
        // Call database API to delete player
        const deleteResult = await apiPost('players.php', {
          op: 'delete',
          id: playerId
        });

        return { ok: true, message: deleteResult.message || 'Player removed successfully' };
      } catch (error) {
        console.error('Failed to remove player:', error);
        throw new Error('Failed to remove player: ' + error.message);
      }
    }

    if (action === 'ebl_reset_board'){
      // Use database API to reset board instead of localStorage
      const slug = toSlug(data.org);
      
      try {
        // Reset all player stats for this ladder
        const resetResult = await apiPost('players.php', {
          op: 'reset_stats',
          ladder: slug
        });

        return { ok: true, message: resetResult.message };
      } catch (error) {
        console.error('Failed to reset board:', error);
        throw new Error('Failed to reset board: ' + error.message);
      }
    }

    if (action === 'ebl_cancel_challenge'){
      // Call database API to cancel challenge
      const response = await apiPost('challenges.php', {
        op: 'update',
        id: parseInt(data.challengeId),
        status: 'cancelled'
      });
      
      return { ok: true };
    }

    if (action === 'ebl_forfeit_challenge'){
      // Call database API to record forfeit match
      const challengeId = parseInt(data.challengeId);
      const winnerId = parseInt(data.winnerId);
      
      try {
        const response = await apiPost('matches.php', {
          op: 'create',
          challenge_id: challengeId,
          winner_id: winnerId,
          is_forfeit: true
        });

        return { ok: true };
      } catch (error) {
        console.error('Error recording forfeit match:', error);
        throw new Error('Failed to record forfeit match: ' + error.message);
      }
    }

    if (action === 'ebl_cancel_completed_challenge'){
      // Call database API to delete the match
      const matchId = parseInt(data.challengeId);
      
      try {
        const response = await apiPost('matches.php', {
          op: 'delete',
          id: matchId
        });

        return { ok: true };
      } catch (error) {
        console.error('Error deleting match:', error);
        throw new Error('Failed to delete match: ' + error.message);
      }
    }

    if (action === 'ebl_record_challenge'){
      // Call database API to record match result
      const challengeId = parseInt(data.challengeId);
      const winnerId = (data.winner === 'C') ? 
        (data.challengerRid ? parseInt(data.challengerRid) : null) : 
        (data.defenderRid ? parseInt(data.defenderRid) : null);
      
      if (!winnerId) {
        throw new Error('Unable to determine winner ID');
      }

      const requestData = {
        op: 'create',
        challenge_id: challengeId,
        winner_id: winnerId,
        is_forfeit: !!data.isForfeit,
        completed_at: data.completedAt,
        challenger_score: data.challengerScore,
        defender_score: data.defenderScore
      };

      try {
        const response = await apiPost('matches.php', requestData);

        return { ok: true, id: response.id };
      } catch (apiError) {
        console.error('matches.php API error:', apiError);
        throw new Error(`API Error: ${apiError.message}`);
      }
    }

    throw new Error('Unknown action: '+action);
  }

  // ---- Ladder Management ----
  const LADDERS_KEY = "ebl_ladders_v1";
  
  async function getAllLadders() {
    // Check cache first
    const cached = getCachedLadders();
    if (cached) {
      return cached;
    }
    
    try {
      const response = await apiGet('ladders.php');
      const ladders = response.ladders || [];
      
      // Convert array to object with id as key for backward compatibility
      const laddersObj = {};
      ladders.forEach(ladder => {
        laddersObj[ladder.id] = ladder;
      });
      
      // Cache the result
      cacheLadders(laddersObj);
      
      return laddersObj;
    } catch (error) {
      console.error('Error loading ladders from database:', error);
      return {};
    }
  }
  
  async function addLadder(ladderData) {
    try {
      // Generate slug from name
      const slug = toSlug(ladderData.ladder_name || ladderData.name);
      
      // Add to database via API
      const response = await apiPost('ladders.php', {
        op: 'create',
        ladder_name: ladderData.ladder_name || ladderData.name,
        slug: slug,
        description: ladderData.description,
        contact: ladderData.contact,
        phone: ladderData.phone,
        email: ladderData.email,
        status: ladderData.status
      });
      
      if (response.ok) {
    const ladder = {
          id: response.id,
          name: ladderData.ladder_name || ladderData.name,
          slug: slug,
      description: ladderData.description || '',
      contact: ladderData.contact || '',
      phone: ladderData.phone || '',
      email: ladderData.email || '',
      status: 'active',
      created: new Date().toISOString(),
      lastModified: new Date().toISOString()
    };

    return ladder;
      } else {
        throw new Error('Database creation failed');
      }
    } catch (error) {
      console.error('Error adding ladder to database:', error);
      throw new Error('Failed to add ladder: ' + error.message);
    }
  }
  
  async function updateLadder(ladderId, ladderData) {
    try {
      // Generate slug from name if name is being updated
      const slug = ladderData.name ? toSlug(ladderData.name) : undefined;
      
      // Update in database via API
      const response = await apiPost('ladders.php', {
        op: 'update',
        id: ladderId,
        ladder_name: ladderData.ladder_name || ladderData.name,
        slug: slug || toSlug(ladderData.ladder_name || ladderData.name),
        description: ladderData.description,
        contact: ladderData.contact,
        phone: ladderData.phone,
        email: ladderData.email,
        status: ladderData.status
      });
      
      if (response.ok) {
    const updatedLadder = {
          id: ladderId,
          name: ladderData.name || ladderData.ladder_name,
          slug: slug || toSlug(ladderData.name || ladderData.ladder_name),
          description: ladderData.description || '',
          contact: ladderData.contact || '',
          phone: ladderData.phone || '',
          email: ladderData.email || '',
      lastModified: new Date().toISOString()
    };

    return updatedLadder;
      } else {
        throw new Error('Database update failed');
      }
    } catch (error) {
      console.error('Error updating ladder in database:', error);
      throw new Error('Failed to update ladder: ' + error.message);
    }
  }
  
  async function deleteLadder(ladderId) {
    try {
      // Delete from database via API
      const response = await apiPost('ladders.php', {
        op: 'delete',
        id: ladderId
      });
      
      if (response.ok) {

    return true;
      } else {
        throw new Error('Database deletion failed');
      }
    } catch (error) {
      console.error('Error deleting ladder from database:', error);
      throw new Error('Failed to delete ladder: ' + error.message);
    }
  }
  
  async function updateActiveLaddersArray() {
    try {
      const allLadders = await getAllLadders();
    const ladderNames = Object.values(allLadders)
      .filter(ladder => ladder.status === 'active')
      .map(ladder => ladder.name);
    
    // Update the global DEFAULT_LADDERS array
    window.DEFAULT_LADDERS = ladderNames;
    } catch (error) {
      console.error('Error updating active ladders array:', error);
      window.DEFAULT_LADDERS = [];
    }
  }
  
  async function renderLadderManagement() {
  const tbody = document.querySelector('#laddersBody');
  const table = document.querySelector('#ladderManagementTable table');
  if (!tbody || !table) return;
  tbody.innerHTML = '';
  
  // Add/remove CSS class based on whether specific ladder is selected
  const isSpecificLadder = currentOrg && currentOrg !== '__ALL__' && currentOrg !== ALL_LADDERS_VALUE;
  if (isSpecificLadder) {
    table.classList.add('specific-ladder-selected');
  } else {
    table.classList.remove('specific-ladder-selected');
  }

  try {
    let rows = [];
    
    if (!currentOrg || currentOrg === '__ALL__' || currentOrg === ALL_LADDERS_VALUE) {
      // Show all ladders

      const r = await apiGet('ladders.php');
      rows = (r.ladders || []);
    } else {
      // Show only the selected ladder

      const r = await apiGet('ladders.php');
      const allLadders = (r.ladders || []);
      rows = allLadders.filter(l => l.name === currentOrg);
    }
    
    if (!rows.length) {
      const tr = document.createElement('tr');
      const message = (!currentOrg || currentOrg === '__ALL__' || currentOrg === ALL_LADDERS_VALUE) 
        ? 'No ladders.' 
        : `No ladder found matching "${currentOrg}".`;
      const colspan = isSpecificLadder ? "6" : "7"; // One less column when ladder name is hidden
      tr.innerHTML = `<td colspan="${colspan}" style="text-align:center;color:var(--gray-600)">${message}</td>`;
      tbody.appendChild(tr);
      return;
    }

    rows.forEach(l => {
      const tr = document.createElement('tr');
      // Check if we should mask emails (Welcome Zone players)
      // Check multiple possible identifiers for Welcome Zone
      const isWelcomeZone = window.currentOrg === 'Welcome Zone' || 
                           window.currentOrg === 'welcome-zone' || 
                           window.currentOrg === 'welcome_zone' ||
                           l.name === 'Welcome Zone' ||
                           l.slug === 'welcome-zone';
      const shouldMaskEmail = isWelcomeZone && window.userRole === 'player';
      const displayEmail = shouldMaskEmail ? maskEmail(l.email || '') : (l.email || '');
      
      tr.innerHTML = `
        <td>${escapeHtml(l.contact || '')}</td>
        <td class="ladder-name-data">${escapeHtml(l.name)}</td>
        <td>${escapeHtml(displayEmail)}</td>
        <td>${escapeHtml(l.phone || '')}</td>
        <td>${escapeHtml(l.description || '')}</td>
        <td><span style="color:var(--success)">${escapeHtml(l.status || 'active')}</span></td>
        <td>
          <button class="button action" data-action="edit" data-ladder-id="${l.id}">Edit</button>
          <button class="button action" data-action="delete" data-ladder-id="${l.id}">Delete</button>
        </td>`;
      tbody.appendChild(tr);
    });
  } catch (e) {
    console.warn('renderLadderManagement API failed; showing error message', e);
      const tr = document.createElement('tr');
    tr.innerHTML = `<td colspan="7" style="text-align:center;color:var(--danger)">Error loading ladders. Please refresh the page.</td>`;
      tbody.appendChild(tr);
    return;
  }
}
  
  async function showLadderModal(ladderId = null) {
    const modal = document.querySelector('#ladderModal');
    const modalTitle = document.querySelector('#ladderModalTitle');
    const form = document.querySelector('#ladderForm');
    
    if (ladderId) {
      try {
        // Get ladder data from database
        const response = await apiGet('ladders.php');
        const ladders = response.ladders || [];
        const ladder = ladders.find(l => l.id == ladderId);
        
        if (!ladder) {
          console.error('Ladder not found:', ladderId);
          showUserMessage('Ladder not found. Please refresh and try again.', 'error');
          return;
        }
        
        modalTitle.textContent = 'Edit Ladder';
        form.querySelector('#ladderName').value = ladder.name || '';
      form.querySelector('#ladderDescription').value = ladder.description || '';
      form.querySelector('#ladderContact').value = ladder.contact || '';
      form.querySelector('#ladderPhone').value = ladder.phone || '';
      form.querySelector('#ladderEmail').value = ladder.email || '';
      form.querySelector('#ladderStatus').value = ladder.status || 'active';

      } catch (error) {
        console.error('Error loading ladder data:', error);
        showUserMessage('Error loading ladder data. Please try again.', 'error');
        return;
      }
    } else {
      modalTitle.textContent = 'Add Ladder';
      form.reset();
    }
    
    modal.style.display = 'block';
    modal.dataset.ladderId = ladderId || '';
  }
  
  async function saveLadder() {
  const form = document.querySelector('#ladderForm');
  const formData = new FormData(form);
  const ladderId = form.closest('.modal-overlay').dataset.ladderId;
  const name = formData.get('ladder_name');
  const description = formData.get('description');
  const contact = formData.get('contact');
  const phone = formData.get('phone');
  const email = formData.get('email');
  const status = formData.get('status');
  const slug = toSlug(name);

  // Clear any existing validation errors
  clearValidationError('ladderEmail');
  clearValidationError('ladderPhone');

  // Validate required fields
  if (!email || email.trim() === '') {
    showValidationError('ladderEmail', 'Email address is required');
    return;
  }

  if (!phone || phone.trim() === '') {
    showValidationError('ladderPhone', 'Phone number is required');
    return;
  }

  // Validate email format
  if (!validateEmail(email)) {
    showValidationError('ladderEmail', 'Please enter a valid email address (e.g., user@domain.com)');
    return;
  }

  // Validate phone format
  if (!validatePhone(phone)) {
    showValidationError('ladderPhone', 'Please enter a valid phone number with at least 10 digits');
    return;
  }

  const ladderData = {
    ladder_name: name,
    description: description,
    contact: contact,
    phone: phone,
    email: email,
    status: status
  };

  try {
    if (ladderId) {
      await updateLadder(ladderId, ladderData); // database edit
    } else {
      await addLadder(ladderData); // database create
    }
    if (typeof populateOrgSelect === 'function') await populateOrgSelect();
    if (typeof renderLadderManagement === 'function') await renderLadderManagement();
    const modal = document.querySelector('#ladderModal'); if (modal) modal.style.display='none';
  } catch (e) {
    alert('Ladder save failed: ' + (e?.message || e));
  }
}
  
  async function deleteLadderConfirm(ladderId) {
    try {
      // Get ladder data from database
      const response = await apiGet('ladders.php');
      const ladders = response.ladders || [];
      const ladder = ladders.find(l => l.id == ladderId);
      
      if (!ladder) {
        console.error('Ladder not found for deletion:', ladderId);
        showUserMessage('Ladder not found. Please refresh and try again.', 'error');
        return;
      }

      if (confirm(`Are you sure you want to delete the ladder "${ladder.name || 'Unknown'}"?`)) {
        try {
          await deleteLadder(ladderId);
          await renderLadderManagement();
        populateOrgSelect(); // Refresh the dropdown
        
        showUserMessage('Ladder deleted successfully!', 'success');
      } catch (error) {
        showUserMessage('Error deleting ladder: ' + error.message, 'error');
      }
      }
    } catch (error) {
      console.error('Error loading ladder data for deletion:', error);
      showUserMessage('Error loading ladder data. Please try again.', 'error');
    }
  }

  // ---- Player Management ----
  
  async function addPlayer(playerData) {
    try {
      // Add to database via API
      const response = await apiPost('players.php', {
        name: playerData.player_name || playerData.name,
        email: playerData.email || '',
        phone: playerData.phone || '',
        ladder: playerData.ladder,
        status: playerData.status || 'active'
      });
      
      if (response.ok) {
    const player = {
          id: response.player_id,
          name: playerData.player_name || playerData.name,
      email: playerData.email || '',
      phone: playerData.phone || '',
      ladder: playerData.ladder,
      status: playerData.status || 'active',
      created: new Date().toISOString(),
      lastModified: new Date().toISOString()
    };

    return player;
      } else {
        throw new Error('Database creation failed');
      }
    } catch (error) {
      console.error('Error adding player to database:', error);
      throw new Error('Failed to add player: ' + error.message);
    }
  }
  
  async function updatePlayer(playerId, playerData) {
    try {
      // Update in database via API
      const response = await apiPost('players.php', {
        op: 'update',
        id: playerId,
        name: playerData.name || playerData.player_name,
        email: playerData.email || '',
        phone: playerData.phone || '',
        ladder: playerData.ladder || ''
      });
      
      if (response.ok) {
    const updatedPlayer = {
          id: playerId,
          name: playerData.name || playerData.player_name,
          email: playerData.email || '',
          phone: playerData.phone || '',
          ladder: playerData.ladder || '',
          status: playerData.status || 'active',
      lastModified: new Date().toISOString()
    };

    return updatedPlayer;
      } else {
        throw new Error('Database update failed');
      }
    } catch (error) {
      console.error('Error updating player in database:', error);
      throw new Error('Failed to update player: ' + error.message);
    }
  }
  
  async function deletePlayer(playerId) {
    try {
      // Delete from database via API
      const response = await apiPost('players.php', {
        op: 'delete',
        id: playerId
      });
      
      if (response.ok) {

    return true;
      } else {
        throw new Error('Database deletion failed');
      }
    } catch (error) {
      console.error('Error deleting player from database:', error);
      throw new Error('Failed to delete player: ' + error.message);
    }
  }
  
async function renderPlayerManagement() {
  const tbody = document.querySelector('#playersBody');
  const table = document.querySelector('#playerManagementTable table');
  if (!tbody || !table) return;
  tbody.innerHTML = '';

  // Add/remove CSS class based on whether specific ladder is selected
  const isSpecificLadder = currentOrg && currentOrg !== '__ALL__' && currentOrg !== ALL_LADDERS_VALUE;
  if (isSpecificLadder) {
    table.classList.add('specific-ladder-selected');
  } else {
    table.classList.remove('specific-ladder-selected');
  }

  const sel = (currentOrg || document.querySelector('#orgDropdownText')?.textContent || '').trim();

  
  let rows = [];
  
  if (!currentOrg || currentOrg === '__ALL__' || currentOrg === ALL_LADDERS_VALUE) {
    // Show all players from all ladders

    const r = await apiGet('players.php?ladder=all');
    rows = r.players || [];
  } else {
    // Show players from specific ladder
    const slug = toSlug(currentOrg);

  const r = await apiGet(`players.php?ladder=${slug}`);

    rows = r.players || [];

  }

  if (!rows.length) {
    const tr = document.createElement('tr');
    const colspan = isSpecificLadder ? "6" : "7"; // One less column when ladder column is hidden
    tr.innerHTML = `<td colspan="${colspan}" style="text-align:center;color:var(--gray-600)">No players yet.</td>`;
    tbody.appendChild(tr);
    return;
  }

  // Get ladder names for display
  let ladderNames = {};
  if (sel === 'All Ladders' || sel === '__ALL__') {
    // When showing all players, we need to get ladder names
    try {
      const allLadders = await getAllLadders();
      Object.values(allLadders).forEach(ladder => {
        ladderNames[ladder.slug] = ladder.name;
      });
    } catch (error) {
      console.error('Error loading ladder names:', error);
    }
  }

  rows.forEach(p => {
    const tr = document.createElement('tr');
    // Determine what to show in the ladder column
    let ladderDisplay = sel; // Default to current selection
    if (sel === 'All Ladders' || sel === '__ALL__') {
      // When showing all players, show the actual ladder name for each player
      ladderDisplay = ladderNames[p.ladder] || p.ladder || 'Unknown Ladder';
    }
    
    // Check if we should mask emails (Welcome Zone players)
    // Check multiple possible identifiers for Welcome Zone
    const isWelcomeZone = window.currentOrg === 'Welcome Zone' || 
                         window.currentOrg === 'welcome-zone' || 
                         window.currentOrg === 'welcome_zone' ||
                         window.userLadderSlug === 'welcome-zone' ||
                         p.ladder === 'welcome-zone' ||
                         p.ladder_name === 'Welcome Zone';
    const shouldMaskEmail = isWelcomeZone && window.userRole === 'player';
    const displayEmail = shouldMaskEmail ? maskEmail(p.email || '') : (p.email || '');
    
    tr.innerHTML = `
      <td>${escapeHtml(p.name || '')}</td>
      ${(window.isLadderManagerMode && !isWelcomeZone) ? '' : `<td class="ladder-data">${escapeHtml(ladderDisplay)}</td>`}
      <td>${escapeHtml(displayEmail)}</td>
      <td>${escapeHtml(p.phone || '')}</td>
      <td>${escapeHtml(p.notes || '')}</td>
      <td><span style="color:var(--success)">active</span></td>
      <td>
        <button class="button action" data-action="edit" data-player-id="${p.id}">Edit</button>
        <button class="button action" data-action="delete" data-player-id="${p.id}">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });
}
  
  async function showPlayerModal(playerId = null) {
    const modal = document.querySelector('#playerModal');
    const modalTitle = document.querySelector('#playerModalTitle');
    const form = document.querySelector('#playerForm');
    
    // Populate ladder dropdown
    const ladderSelect = form.querySelector('#playerLadder');
    if (window.isLadderManagerMode && currentOrg && currentOrg !== ALL_LADDERS_VALUE) {
      // In ladder manager mode, hide the ladder dropdown and auto-assign to current ladder
      ladderSelect.style.display = 'none';
      ladderSelect.parentElement.style.display = 'none';
      // Set the value to current ladder
      ladderSelect.value = currentOrg;
    } else {
      // Admin mode: show ladder dropdown
      ladderSelect.innerHTML = '<option value="">Select a ladder...</option>';
      try {

        const allLadders = await getAllLadders();

        const allLadderValues = Object.values(allLadders);

      const ladders = Object.values(allLadders)
          .map(ladder => ({ name: ladder.name, slug: ladder.slug }));

      ladders.forEach(ladder => {
        const option = document.createElement('option');
          option.value = ladder.slug; // Use slug instead of name for API compatibility
          option.textContent = ladder.name;
        ladderSelect.appendChild(option);
      });

      } catch (error) {
        console.error('Error loading ladders for player form:', error);
        showUserMessage('Error loading ladders. Please refresh and try again.', 'error');
        return;
      }
    }
    
    if (playerId) {
      try {
        const allPlayers = await getAllPlayers();
        const player = allPlayers[playerId];
        if (!player) {
          showUserMessage('Player not found. Please refresh and try again.', 'error');
          return;
        }
      modalTitle.textContent = 'Edit Player';
      form.querySelector('#playerName').value = player.name;
      form.querySelector('#playerEmail').value = player.email || '';
      form.querySelector('#playerPhone').value = player.phone || '';
      form.querySelector('#playerLadder').value = player.ladder;
      form.querySelector('#playerStatus').value = player.status;
        form.querySelector('#playerNotes').value = player.notes || '';
      } catch (error) {
        console.error('Error loading player data:', error);
        showUserMessage('Error loading player data. Please refresh and try again.', 'error');
        return;
      }
    } else {
      modalTitle.textContent = 'Add New Player';
      form.reset();
    }
    
    modal.style.display = 'block';
    modal.dataset.playerId = playerId || '';
  }
  
  async function savePlayer() {
    const form = document.querySelector('#playerForm');
    const formData = new FormData(form);
    const playerId = form.closest('.modal-overlay').dataset.playerId;
    
    // Clear any existing validation errors
    clearValidationError('playerEmail');
    clearValidationError('playerPhone');

    const email = formData.get('email');
    const phone = formData.get('phone');

    // Validate required fields
    if (!email || email.trim() === '') {
      showValidationError('playerEmail', 'Email address is required');
      return;
    }

    if (!phone || phone.trim() === '') {
      showValidationError('playerPhone', 'Phone number is required');
      return;
    }

    // Validate email format
    if (!validateEmail(email)) {
      showValidationError('playerEmail', 'Please enter a valid email address (e.g., user@domain.com)');
      return;
    }

    // Validate phone format
    if (!validatePhone(phone)) {
      showValidationError('playerPhone', 'Please enter a valid phone number with at least 10 digits');
      return;
    }
    
    const playerData = {
      player_name: formData.get('player_name'),
      email: email,
      phone: phone,
      ladder: formData.get('ladder'),
      status: formData.get('status'),
      notes: formData.get('notes')
    };

    // Validate required fields
    if (!playerData.player_name || !playerData.ladder) {
      showUserMessage('Please fill in all required fields (Name and Ladder).', 'error');
      return;
    }
    
    try {
      if (playerId) {
        await updatePlayer(playerId, playerData);
      } else {
        await addPlayer(playerData);
      }
      
      await renderPlayerManagement();
      
      // Close modal
      const modal = document.querySelector('#playerModal');
      modal.style.display = 'none';
      
      showUserMessage('Player saved successfully!', 'success');
      
    } catch (error) {
      console.error('Player save error:', error);
      showUserMessage('Error saving player: ' + error.message, 'error');
    }
  }
  
  async function deletePlayerConfirm(playerId) {
    try {
      // Get player data from database
      const allPlayers = await getAllPlayers();
      const player = allPlayers[playerId];
      
      if (!player) {
        showUserMessage('Player not found. Please refresh and try again.', 'error');
        return;
      }
      
    if (confirm(`Are you sure you want to delete the player "${player.name}"?`)) {
      try {
          await deletePlayer(playerId);
          await renderPlayerManagement();
        
        showUserMessage('Player deleted successfully!', 'success');
      } catch (error) {
        showUserMessage('Error deleting player: ' + error.message, 'error');
      }
      }
    } catch (error) {
      console.error('Error loading player data for deletion:', error);
      showUserMessage('Error loading player data. Please try again.', 'error');
    }
  }
  
  // ---- CSV Import Functionality ----
  
  function parseCsvFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = function(e) {
        try {
          const csv = e.target.result;
          
          // Check if file is empty
          if (!csv || csv.trim().length === 0) {
            throw new Error('CSV file is empty');
          }
          
          const lines = csv.split('\n').filter(line => line.trim()); // Remove empty lines
          
          // Check if we have at least a header row
          if (lines.length < 1) {
            throw new Error('CSV file must contain at least a header row');
          }
          
          const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
          
          // Check if we have required headers
          if (!headers.includes('name') && !headers.includes('player')) {
            throw new Error('CSV file must contain a "name" or "player" column');
          }
          
          const players = [];
          for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;
            
            const values = parseCsvLine(line);
            if (values.length === 0) continue;
            
            const player = {};
            headers.forEach((header, index) => {
              if (values[index] !== undefined) {
                const value = values[index].trim();
                if (value) {
                  // Map common CSV headers to our player fields
                  switch (header) {
                    case 'name':
                    case 'player':
                    case 'player name':
                    case 'player_name':
                      player.name = value;
                      break;
                    case 'email':
                    case 'email address':
                      player.email = value;
                      break;
                    case 'phone':
                    case 'phone number':
                    case 'telephone':
                      player.phone = value;
                      break;
                    case 'ladder':
                    case 'organization':
                    case 'org':
                    case 'league':
                      player.ladder = value;
                      break;
                    case 'status':
                      player.status = value.toLowerCase() === 'inactive' ? 'inactive' : 'active';
                      break;
                    default:
                      // Store any additional fields
                      player[header] = value;
                  }
                }
              }
            });
            
            // Only add if we have a name
            if (player.name) {
              players.push(player);
            }
          }
          
          resolve(players);
        } catch (error) {
          reject(new Error('Error parsing CSV file: ' + error.message));
        }
      };
      reader.onerror = () => reject(new Error('Error reading file'));
      reader.readAsText(file);
    });
  }
  
  function parseCsvLine(line) {
    const values = [];
    let current = '';
    let inQuotes = false;
    
    try {
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            // Escaped quote
            current += '"';
            i++; // Skip next quote
          } else {
            // Toggle quote state
            inQuotes = !inQuotes;
          }
        } else if (char === ',' && !inQuotes) {
          // End of field
          values.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      
      // Add the last field
      values.push(current.trim());
      
      return values;
    } catch (error) {
      throw new Error(`Error parsing CSV line: "${line}" - ${error.message}`);
    }
  }
  
  async function importPlayersFromCsv(csvPlayers) {
    const allPlayers = getAllPlayers();
    let imported = 0;
    let skipped = 0;
    let errors = [];
    
    csvPlayers.forEach((csvPlayer, index) => {
      try {
        // Validate required fields
        if (!csvPlayer.name) {
          errors.push(`Row ${index + 2}: Missing player name`);
          return;
        }
        
        if (!csvPlayer.ladder) {
          errors.push(`Row ${index + 2}: Missing ladder assignment for ${csvPlayer.name}`);
          return;
        }
        
        // Check if ladder exists
        const ladders = [];
        if (!ladders.includes(csvPlayer.ladder)) {
          errors.push(`Row ${index + 2}: Ladder "${csvPlayer.ladder}" does not exist for ${csvPlayer.name}`);
          return;
        }
        
        // Check for duplicate names in the same ladder
        const existingPlayers = Object.values(allPlayers);
        const duplicate = existingPlayers.find(p => 
          p.name.toLowerCase() === csvPlayer.name.toLowerCase() && 
          p.ladder === csvPlayer.ladder
        );
        
        if (duplicate) {
          errors.push(`Row ${index + 2}: Player "${csvPlayer.name}" already exists in ${csvPlayer.ladder}`);
          return;
        }
        
        // Create player
        const newId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const player = {
          id: newId,
          name: csvPlayer.name,
          email: csvPlayer.email || '',
          phone: csvPlayer.phone || '',
          ladder: csvPlayer.ladder,
          status: csvPlayer.status || 'active',
          created: new Date().toISOString(),
          lastModified: new Date().toISOString()
        };
        
        allPlayers[newId] = player;
        imported++;
        
      } catch (error) {
        errors.push(`Row ${index + 2}: ${error.message}`);
      }
    });
    
    // Refresh player data after import
    if (imported > 0) {
      window.rosterAll = await getAllActivePlayers();
    }
    
    return { imported, skipped, errors };
  }
  
  function showCsvImportResults(results) {
    const { imported, skipped, errors } = results;
    
    let message = `Import completed!\n\n`;
    message += `✅ Imported: ${imported} players\n`;
    message += `⚠️ Skipped: ${skipped} players\n`;
    
    if (errors.length > 0) {
      message += `\n❌ Errors:\n`;
      message += errors.slice(0, 10).join('\n');
      if (errors.length > 10) {
        message += `\n... and ${errors.length - 10} more errors`;
      }
    }
    
    alert(message);
    
    if (imported > 0) {
      showUserMessage(`Successfully imported ${imported} players!`, 'success');
      renderPlayerManagement();
    }
  }

  // ---- Eligibility rules ----
  function isRankedPlayer(p){ return !!p._isRanked; }
  async function getRankedForOrg(org){
    // Use database data instead of ui.players
    const players = await getPlayersForLadder(org);
    // Only assign ranks to players who have actually played matches and have a rank
    const rankedPlayers = players.filter(p => (p.matches || 0) > 0 && p.rank != null);
    // Sort by rank (1, 2, 3, etc.) and map to expected format with rid field
    return rankedPlayers.sort((a, b) => (a.rank || 999) - (b.rank || 999))
      .map(p => ({ ...p, rid: p.id })); // Map id to rid for compatibility
  }
  async function getBottomTwo(org){
    const roster = await getPlayersForLadder(org);
    const ranked = roster.filter(p => p.rank != null && (p.matches || 0) > 0)
      .sort((a, b) => a.rank - b.rank)
      .map(p => ({ ...p, rid: p.id }));
    const n = ranked.length;
    if (n === 0) return [];
    if (n === 1) return ranked;
    return [ ranked[n-2], ranked[n-1] ];
  }
  async function eligibleDefenders(currentOrg, challengerRid){
    const roster = await getPlayersForLadder(currentOrg);
    const rankedPlayers = roster.filter(p => p.rank != null && (p.matches || 0) > 0)
      .sort((a, b) => a.rank - b.rank)
      .map(p => ({ ...p, rid: p.id }));
    const rankedCount = rankedPlayers.length;
    const challOnBoardIdx = rankedPlayers.findIndex(p => String(p.rid)===String(challengerRid));
    const challengerIsRanked = challOnBoardIdx !== -1;

    if (rankedCount === 0){
      // Check if this is the very first match in the ladder using database data
      const hasCompletedMatches = (ui.completed || []).length > 0;
      const hasPendingMatches = (ui.pending || []).length > 0;
      
      // Only allow unranked vs unranked for the very first match
      if (!hasCompletedMatches && !hasPendingMatches) {
      return roster.filter(r => String(r.id)!==String(challengerRid)).map(r => String(r.id));
      } else {
        // If matches have been played but player is still unranked: Can only challenge the bottom 2 ranked players
        if (rankedPlayers.length >= 2) {
          const bottomTwo = rankedPlayers.slice(-2); // Get last 2 players
          return bottomTwo.map(p => String(p.rid));
        } else if (rankedPlayers.length === 1) {
          return [String(rankedPlayers[0].rid)];
        } else {
          return [];
        }
      }
    }

    if (challengerIsRanked){
      const c = rankedPlayers[challOnBoardIdx];
      const start = Math.max(1, c.rank - 2);
      const end   = c.rank - 1;
      const elig = rankedPlayers.filter(p => p.rank >= start && p.rank <= end).map(p => String(p.rid));
      return elig;
    } else {
      const bottomTwo = await getBottomTwo(currentOrg);
      return bottomTwo.map(p => String(p.rid));
    }
  }

  // ---- derived data ----
  async function buildCombinedPlayers(){
    const combined = [];
    // Get all ladders from database
    const allLadders = await getAllLadders();
    
    for (const ladder of allLadders) {
      const org = ladder.slug;
      // Get players for this ladder from database
      const players = await getPlayersForLadder(org);
      const ranked = players.filter(p => (p.matches || 0) > 0 && p.rank != null)
        .sort((a, b) => (a.rank || 999) - (b.rank || 999))
        .map(p => ({
          ...p, 
          rid: p.id, // Map id to rid for compatibility
          wins: (p.wins_m || 0), 
          losses: (p.losses_m || 0), 
          forfeits: (p.forfeits || 0), 
          _isRanked: true, 
          org
        }));
      
      const rankedIds = new Set(ranked.map(p => String(p.rid)));
      const unranked = players.filter(r => !rankedIds.has(String(r.id)))
        .map(r => ({ 
          rid: String(r.id), 
          name: r.name, 
          email: (r.email || makeDummyEmail(r.name, org)), 
          points: 0, 
          matches: 0, 
          wins: 0, 
          losses: 0, 
          winsF: 0, 
          lossesF: 0, 
          rank: null, 
          _isRanked: false, 
          org 
        }));
      unranked.sort((a,b) => a.name.localeCompare(b.name));
      combined.push(...ranked, ...unranked);
    }
    combined.sort((a,b)=>{
      if ((a.org||'').localeCompare(b.org||'')!==0) return (a.org||'').localeCompare(b.org||'');
      const ar=a._isRanked? a.rank:Infinity, br=b._isRanked? b.rank:Infinity;
      if (ar!==br) return ar-br;
      return a.name.localeCompare(b.name);
    });
    return combined;
  }

  async function mergeBoardWithRoster(state){
    const ranked = Array.isArray(state.players) ? state.players
      .filter(p => (p.matches || 0) > 0) // Only rank players with matches
      .map((p,i)=>{
      if (!p.email) {
          // Note: This needs to be made async too, but for now using a placeholder
          p.email = makeDummyEmail(p.name || 'Unknown', currentOrg);
      }
      return ({ ...p, wins:(p.wins||0), losses:(p.losses||0), winsF:(p.winsF||0), lossesF:(p.lossesF||0), rank:i+1, rankIndex:i, _isRanked:true });
    }) : [];
    const rankedIds = new Set(ranked.map(p => String(p.rid)));
    const fallback = await getPlayersForLadder(currentOrg);
    const unranked = fallback
      .filter(r => !rankedIds.has(String(r.id)))
      .map(r => ({ rid: String(r.id), name: r.name, email: (r.email||makeDummyEmail(r.name, currentOrg)), points: 0, matches: 0, wins:0, losses:0, winsF:0, lossesF:0, rank: null, _isRanked:false }));
    unranked.sort((a,b)=> a.name.localeCompare(b.name));
    return [...ranked, ...unranked];
  }

  // ---- render ----
  let ui = { players: [], pending: [], completed: [], roster: [] };

async function renderBoard(){
  const tbody = document.querySelector('#boardBody'); if (!tbody) return; tbody.innerHTML='';
  if (currentOrg === ALL_LADDERS_VALUE) { 
    const tr = document.createElement('tr');
      tr.innerHTML = `<td colspan="9" class="muted">Pick a ladder in the header.</td>`;
    tbody.appendChild(tr);
    return;
  }
  
  // Use cached data if available, otherwise fetch fresh
  let rows = [];
  if (ui.players && ui.players.length > 0) {
    rows = ui.players;
  } else {
    const slug = toSlug(currentOrg);
    const resp = await apiGet(`players.php?ladder=${slug}`);
    rows = (resp.players || []).map(p => ({ ...p, org: currentOrg }));
  }

  const rankedCount = rows.filter(p => p.rank != null).length;


    if (!Array.isArray(rows) || rows.length === 0){
      const tr = document.createElement('tr');
      tr.innerHTML = `<td colspan="9" class="muted">No members found yet.</td>`;
      tbody.appendChild(tr);
      return;
    }

    rows.forEach(p=>{
      const rankText = (p.rank == null ? 'N/R' : p.rank);
      const tr = document.createElement('tr');
      
      tr.innerHTML = `
        <td>${rankText}</td>
        <td>${escapeHtml(p.name)}</td>
        <td class="hide-mobile">${escapeHtml(p.org||'')}</td>
        <td class="hide-mobile">${p.wins_m||0}</td>
        <td class="hide-mobile">${p.losses_m||0}</td>
        <td class="hide-tablet">${p.forfeits||0}</td>
        <td>${p.points||0}</td>
        <td class="hide-mobile">${p.matches||0}</td>`;
      tbody.appendChild(tr);
    });
  }

  // Helper function to get players currently in pending challenges
  function getPlayersInPendingChallenges() {
    const pending = Array.isArray(ui.pending) ? ui.pending : [];
    const playersInPending = new Set();
    pending.forEach(challenge => {
      playersInPending.add(String(challenge.challenger_id));
      playersInPending.add(String(challenge.defender_id));
    });
    return playersInPending;
  }

  async function updateDefenderOptions(){
    const csel = document.querySelector('#challengerSel');
    const dsel = document.querySelector('#defenderSel');
    if (!csel || !dsel) return;

    // If guest user is in challenger mode, filter defenders based on guest's rank
    if (window.userRole === 'guest' && window.guestMode === 'challenger') {
      const rankedPlayers = await getRankedForOrg(currentOrg);
      const guestPlayerId = '83';
      const guestPlayerRank = rankedPlayers.find(p => String(p.rid) === String(guestPlayerId))?.rank;
      
      if (guestPlayerRank === null || guestPlayerRank === undefined) {
        // Guest is unranked - can challenge other unranked or bottom 2 ranked
        const hasCompletedMatches = (ui.completed || []).length > 0;
        const hasPendingMatches = (ui.pending || []).length > 0;
        
        if (!hasCompletedMatches && !hasPendingMatches) {
          // First match - can challenge other unranked players
          const players = await getPlayersForLadder(currentOrg);
          const unrankedPlayers = players.filter(p => {
            const playerRank = rankedPlayers.find(r => String(r.rid) === String(p.id))?.rank;
            return !playerRank && String(p.id) !== '83'; // Exclude guest player
          });
          
          const dOpts = unrankedPlayers.map(r => `<option value="${String(r.id)}">${escapeHtml(r.name)}</option>`).join('');
          dsel.innerHTML = `<option value="">Defender…</option>${dOpts}`;
        } else {
          // Can only challenge bottom 2 ranked players
          const rankedPlayersList = rankedPlayers.sort((a, b) => a.rank - b.rank);
          const bottomTwo = rankedPlayersList.slice(-2);
          
          const dOpts = bottomTwo.map(r => `<option value="${String(r.rid)}">${escapeHtml(r.name)}</option>`).join('');
          dsel.innerHTML = `<option value="">Defender…</option>${dOpts}`;
        }
      } else if (guestPlayerRank === 1) {
        // Guest is rank 1 - cannot challenge anyone
        dsel.innerHTML = `<option value="">No eligible defenders</option>`;
        dsel.disabled = true;
      } else {
        // Guest is ranked (not rank 1) - can challenge players ranked above (within 2 ranks)
        const eligibleDefenders = rankedPlayers.filter(p => {
          return p.rank < guestPlayerRank && p.rank >= guestPlayerRank - 2;
        });
        
        const dOpts = eligibleDefenders.map(r => `<option value="${String(r.rid)}">${escapeHtml(r.name)}</option>`).join('');
        dsel.innerHTML = `<option value="">Defender…</option>${dOpts}`;
      }
      
      dsel.disabled = false;
      return;
    }

    // If regular player is in challenger mode, filter defenders based on player's rank
    if (window.userRole === 'player' && window.playerMode === 'challenger') {
      const rankedPlayers = await getRankedForOrg(currentOrg);
      const playerId = String(window.playerId);
      const playerRank = rankedPlayers.find(p => String(p.rid) === String(playerId))?.rank;
      
      if (playerRank === null || playerRank === undefined) {
        // Player is unranked - can challenge other unranked or bottom 2 ranked
        const hasCompletedMatches = (ui.completed || []).length > 0;
        const hasPendingMatches = (ui.pending || []).length > 0;
        
        if (!hasCompletedMatches && !hasPendingMatches) {
          // First match - can challenge other unranked players
          const players = await getPlayersForLadder(currentOrg);
          const unrankedPlayers = players.filter(p => {
            const playerRank = rankedPlayers.find(r => String(r.rid) === String(p.id))?.rank;
            return !playerRank && String(p.id) !== String(window.playerId); // Exclude current player
          });
          
          const dOpts = unrankedPlayers.map(r => `<option value="${String(r.id)}">${escapeHtml(r.name)}</option>`).join('');
          dsel.innerHTML = `<option value="">Defender…</option>${dOpts}`;
        } else {
          // Can only challenge bottom 2 ranked players
          const rankedPlayersList = rankedPlayers.sort((a, b) => a.rank - b.rank);
          const bottomTwo = rankedPlayersList.slice(-2);
          
          const dOpts = bottomTwo.map(r => `<option value="${String(r.rid)}">${escapeHtml(r.name)}</option>`).join('');
          dsel.innerHTML = `<option value="">Defender…</option>${dOpts}`;
        }
      } else if (playerRank === 1) {
        // Player is rank 1 - cannot challenge anyone
        dsel.innerHTML = `<option value="">No eligible defenders</option>`;
        dsel.disabled = true;
      } else {
        // Player is ranked (not rank 1) - can challenge players ranked above (within 2 ranks)
        const eligibleDefenders = rankedPlayers.filter(p => {
          return p.rank < playerRank && p.rank >= playerRank - 2;
        });
        
        const dOpts = eligibleDefenders.map(r => `<option value="${String(r.rid)}">${escapeHtml(r.name)}</option>`).join('');
        dsel.innerHTML = `<option value="">Defender…</option>${dOpts}`;
      }
      
      dsel.disabled = false;
      return;
    }

    if (currentOrg === ALL_LADDERS_VALUE){
      document.querySelector('#createChallengeBtn')?.setAttribute('disabled','disabled');
      dsel.innerHTML = `<option value="">Defender</option>`;
      dsel.disabled = true;
      return;
    }

    const chalRid = csel.value;
    const rankedPlayers = await getRankedForOrg(currentOrg);
    const rankedCount = rankedPlayers.length;

    if (!chalRid){
      if (rankedCount === 0){
        // Check if this is the very first match in the ladder using database data
        const hasCompletedMatches = (ui.completed || []).length > 0;
        const hasPendingMatches = (ui.pending || []).length > 0;
        
        if (!hasCompletedMatches && !hasPendingMatches) {
          // Get players currently in pending challenges
          const playersInPending = getPlayersInPendingChallenges();

          // Get all players for this ladder
          const allPlayers = await getPlayersForLadder(currentOrg);

          // For unranked players (first match), allow any other player as defender
          const availableDefenders = allPlayers;

          const opts = availableDefenders.map(r => `<option value="${String(r.id)}">${escapeHtml(r.name)}</option>`).join('');

        dsel.innerHTML = `<option value="">Defender…</option>${opts}`;
        dsel.disabled = false;
        } else {
          // If there are existing matches but no ranked players, no one can be challenged
          dsel.innerHTML = `<option value="">No eligible defenders</option>`;
          dsel.disabled = true;
        }
      } else {
        dsel.innerHTML = `<option value="">Defender…</option>`;
        dsel.disabled = false;
      }
      return;
    }

    let orgForElig = currentOrg;
    if (orgForElig === ALL_LADDERS_VALUE){
      const all = getAllActivePlayers();
      const rec = all.find(r => String(r.id)===String(chalRid));
      orgForElig = rec ? rec.org : currentOrg;
    }
    const elig = await eligibleDefenders(orgForElig, chalRid);
    
    // For ranked players, eligibleDefenders() already handles rank-based eligibility
    const availableEligible = elig;
    
    // Get all players for this ladder to map IDs to names
    const allPlayers = await getPlayersForLadder(orgForElig);
    const rosterById = {};
    allPlayers.forEach(player => {
      rosterById[String(player.id)] = player.name;
    });
    
    const opts = availableEligible.map(rid => {
      const playerName = rosterById[String(rid)] || `#${rid}`;
      return `<option value="${rid}">${escapeHtml(playerName)}</option>`;
    }).join('');
    dsel.innerHTML = `<option value="">Defender…</option>${opts}`;
    dsel.disabled = false;
  }

  async function renderSelects(){
    const csel = document.querySelector('#challengerSel');
    const dsel = document.querySelector('#defenderSel');
    if (!csel || !dsel) return;

    // Get players currently in pending challenges
    const playersInPending = getPlayersInPendingChallenges();
    
    // Check if this is the very first match in the ladder using database data
    const hasCompletedMatches = (ui.completed || []).length > 0;
    const hasPendingMatches = (ui.pending || []).length > 0;
    const rankedPlayers = await getRankedForOrg(currentOrg);
    const rankedCount = rankedPlayers.length;
    
    let availableChallengers = [];
    
    // Special handling for guest user in defender mode
    if (window.userRole === 'guest' && window.guestMode === 'defender') {
      // Get guest player's rank
      const guestPlayerId = '83';
      const guestPlayerRank = rankedPlayers.find(p => String(p.rid) === String(guestPlayerId))?.rank;
      
      if (guestPlayerRank === null || guestPlayerRank === undefined) {
        // Guest is unranked - no one can challenge unranked players
        availableChallengers = [];
      } else if (guestPlayerRank === 1) {
        // Guest is rank 1 - no one can challenge rank 1
        availableChallengers = [];
      } else {
        // Guest is ranked (not rank 1) - players ranked below can challenge AND unranked players
        const players = await getPlayersForLadder(currentOrg);
        availableChallengers = players.filter(r => {
          const playerRank = rankedPlayers.find(p => String(p.rid) === String(r.id))?.rank;
          
          // Include ranked players below guest (within 2 ranks) OR unranked players
          if ((playerRank && playerRank > guestPlayerRank && playerRank <= guestPlayerRank + 2) || 
              !playerRank) {
            return !playersInPending.has(String(r.id));
          }
          return false;
        });
      }
    }
    // Special handling for regular player in defender mode (same logic as guest)
    else if (window.userRole === 'player' && window.playerMode === 'defender') {
      // Get player's rank
      const playerId = String(window.playerId);
      const playerRank = rankedPlayers.find(p => String(p.rid) === String(playerId))?.rank;
      
      if (playerRank === null || playerRank === undefined) {
        // Player is unranked - no one can challenge unranked players
        availableChallengers = [];
      } else if (playerRank === 1) {
        // Player is rank 1 - no one can challenge rank 1
        availableChallengers = [];
      } else {
        // Player is ranked (not rank 1) - players ranked below can challenge AND unranked players
        const players = await getPlayersForLadder(currentOrg);
        availableChallengers = players.filter(r => {
          const challengerRank = rankedPlayers.find(p => String(p.rid) === String(r.id))?.rank;
          
          // Include ranked players below player (within 2 ranks) OR unranked players
          if ((challengerRank && challengerRank > playerRank && challengerRank <= playerRank + 2) || 
              !challengerRank) {
            return !playersInPending.has(String(r.id));
          }
          return false;
        });
      }
    } else if (rankedCount === 0) {
      // If no ranked players, only allow challengers for the very first match
      if (!hasCompletedMatches && !hasPendingMatches) {
        const players = await getPlayersForLadder(currentOrg);
        availableChallengers = players.filter(r => 
          !playersInPending.has(String(r.id))
        );
      } else {
        // If there are existing matches but no ranked players, no one can challenge
        availableChallengers = [];
      }
    } else {
      // Normal case: only players who can challenge others (exclude rank 1)
      const players = await getPlayersForLadder(currentOrg);
      const rankedPlayers = await getRankedForOrg(currentOrg);
      
      // Filter out only rank 1 players (they can't challenge anyone)
      availableChallengers = players.filter(r => {
        const playerRank = rankedPlayers.find(p => String(p.rid) === String(r.id))?.rank;
        const isRank1 = playerRank === 1;
        
        // Allow all players except Rank 1 (players can have multiple pending challenges)
        return !isRank1;
      });
    }
    
    const cOpts = availableChallengers.map(r=>`<option value="${String(r.id)}">${escapeHtml(r.name)}</option>`).join('');
    csel.innerHTML = `<option value="">Challenger…</option>${cOpts}`;
    csel.onchange = async () => await updateDefenderOptions();

    if (currentOrg === ALL_LADDERS_VALUE){
      document.querySelector('#createChallengeBtn')?.setAttribute('disabled','disabled');
      dsel.innerHTML = `<option value="">Defender</option>`;
      return;
    }

    document.querySelector('#createChallengeBtn')?.removeAttribute('disabled');
    const ranked = ui.players.filter(p=>p._isRanked);
    const boardIsEmpty = ranked.length === 0;

    // Update defender options after challenger dropdown is populated
    await updateDefenderOptions();
    
    // Restore form draft if available
    const draft = getDraftForm('challenge');
    if (draft) {
      if (draft.challengerRid && csel.querySelector(`option[value="${draft.challengerRid}"]`)) {
        csel.value = draft.challengerRid;
        await updateDefenderOptions();
        if (draft.defenderRid && dsel.querySelector(`option[value="${draft.defenderRid}"]`)) {
          dsel.value = draft.defenderRid;
        }
      }
    }
    
    // Add event listeners to save form drafts
    csel.addEventListener('change', () => {
      const formData = {
        challengerRid: csel.value,
        defenderRid: dsel.value,
        ladder: currentOrg
      };
      saveDraftForm('challenge', formData);
    });
    
    dsel.addEventListener('change', () => {
      const formData = {
        challengerRid: csel.value,
        defenderRid: dsel.value,
        ladder: currentOrg
      };
      saveDraftForm('challenge', formData);
    });
  }

  function renderPending(){
    const tb = document.querySelector('#pendingBody'); if (!tb) return; tb.innerHTML='';
    const pendingTable = tb.closest('table');
    const pendingThead = pendingTable?.querySelector('thead');
    
    // Show/hide ladder column header based on current selection
    const ladderHeader = pendingThead?.querySelector('th.hide-mobile');
    if (ladderHeader) {
      ladderHeader.style.display = (currentOrg === ALL_LADDERS_VALUE) ? '' : 'none';
    }
    const helperText = pendingTable?.closest('.card')?.querySelector('.helper-text');

    if (currentOrg === ALL_LADDERS_VALUE){
      document.querySelector('#createChallengeBtn')?.setAttribute('disabled','disabled');
      const all = Array.isArray(ui.pending) ? ui.pending : [];
      const completedMatchIds = new Set((ui.completed || []).map(match => match.challenge_id || match.id));
      const filtered = all.filter(challenge => !completedMatchIds.has(challenge.id));
      
      if (filtered.length===0){
        const colspan = (currentOrg === ALL_LADDERS_VALUE) ? '9' : '8';
        tb.innerHTML=`<tr><td colspan="${colspan}" class="muted">No active challenges.</td></tr>`;
        if (pendingThead) pendingThead.style.display = 'none';
        if (helperText) helperText.style.display = 'none';
      } else {
        // Show all pending challenges when "All Ladders" is selected
        const colspan = (currentOrg === ALL_LADDERS_VALUE) ? '9' : '8';
        tb.innerHTML=`<tr><td colspan="${colspan}" class="muted">Showing all ladders - select a specific ladder to see challenges.</td></tr>`;
        if (pendingThead) pendingThead.style.display = 'none';
        if (helperText) helperText.style.display = 'none';
      }
      return;
    }

    // Filter pending challenges for the selected ladder and exclude completed matches
    const all = Array.isArray(ui.pending) ? ui.pending : [];
    const completedMatchIds = new Set((ui.completed || []).map(match => match.challenge_id || match.id));

    if (all.length > 0) {

      all.forEach((challenge, index) => {

      });
    }

    if (ui.completed && ui.completed.length > 0) {

      ui.completed.forEach((match, index) => {

      });
    }
    
    const filtered = all.filter(challenge => {
      const matchesOrg = challenge.org === currentOrg;
      const isCompleted = completedMatchIds.has(challenge.id);
      
      
      return matchesOrg && !isCompleted;
    });

    if (filtered.length===0){
      const colspan = (currentOrg === ALL_LADDERS_VALUE) ? '6' : '5';
      tb.innerHTML=`<tr><td colspan="${colspan}" class="muted">No active challenges for ${currentOrg}.</td></tr>`;
      if (pendingThead) pendingThead.style.display = 'none';
      if (helperText) helperText.style.display = 'none';
      return;
    }
    
    if (pendingThead) pendingThead.style.display = '';
    if (helperText) helperText.style.display = '';

    const findRosterById = (rid)=> {
      const found = (window.rosterAll || []).find(r => String(r.id)===String(rid));
      if (!found) {
      }
      return found;
    };
    let hasUnscheduledMatches = false;

    filtered.forEach((c)=>{
      const createdRaw = c.createdAtISO ? new Date(c.createdAtISO) : null;
      const created = createdRaw && !Number.isNaN(createdRaw.getTime()) ? createdRaw : null;
        const chName = (findRosterById(c.challengerRid)?.name) || '?';
        const dfName = (findRosterById(c.defenderRid)?.name)   || '?';
      const isScheduled = c.scheduledAt && c.scheduledAt.trim() !== '';
      
      if (!isScheduled) hasUnscheduledMatches = true;
      
      const tr = document.createElement('tr');
        const ladderColumn = (currentOrg === ALL_LADDERS_VALUE) ? `<td class="hide-mobile">${escapeHtml(c._org||'')}</td>` : '';
        tr.innerHTML = `
          ${ladderColumn}
          <td>${escapeHtml(chName)}</td>
          <td><input type="number" min="0" max="11" class="score-input" data-role="chScore" aria-label="Games won by ${escapeHtml(chName)}" placeholder=""></td>
          <td>${escapeHtml(dfName)}</td>
          <td><input type="number" min="0" max="11" class="score-input" data-role="dfScore" aria-label="Games won by ${escapeHtml(dfName)}" placeholder=""></td>
          <td>${created ? created.toLocaleDateString() : '—'}</td>
          <td>
            <input type="date" class="scheduled-input" data-challenge-id="${c.id}" 
                   value="${c.scheduled_at ? c.scheduled_at.slice(0, 10) : ''}" 
                   aria-label="Schedule match date">
          </td>
          <td>
            <input type="date" class="completed-input" data-challenge-id="${c.id}" 
                   data-role="completedDate"
                   value="${c.completed_at ? c.completed_at.slice(0, 10) : ''}" 
                   aria-label="Set completion date" required>
          </td>
          <td>
            <div class="actions">${IS_ADMIN && ADMIN_TOOLS ? `<button class="button action" data-act="record" data-id="${c.id}" data-chal="${c.challengerRid}" data-def="${c.defenderRid}" data-org="${escapeHtml(c._org||'')}" aria-label="Record match result">Record</button> <button class="button action" data-act="forfeit" data-id="${c.id}" data-org="${escapeHtml(c._org||'')}" aria-label="Mark as forfeit">Forfeit</button> <button class="button action" data-act="cancel" data-id="${c.id}" data-org="${escapeHtml(c._org||'')}" aria-label="Cancel challenge">Cancel</button>` : `<span class="muted">Awaiting admin action</span>`}</div>
          </td>
        `;
        tb.appendChild(tr);
    });
    
    // Update helper text based on scheduling status
    if (helperText) {
      helperText.innerHTML = 'The following challenges have been made but may not yet be scheduled.';
    }
  }

  function renderCompleted(){
    const tb = document.querySelector('#completedBody'); if (!tb) return; tb.innerHTML='';
    const completedTable = tb.closest('table');
    const completedThead = completedTable?.querySelector('thead');
    
    // Show/hide ladder column header based on current selection
    const ladderHeader = completedThead?.querySelector('th.hide-mobile');
    if (ladderHeader) {
      ladderHeader.style.display = (currentOrg === ALL_LADDERS_VALUE) ? '' : 'none';
    }
    
    // Filter completed matches for the selected ladder
    const all = Array.isArray(ui.completed) ? ui.completed : [];
    const rows = currentOrg === ALL_LADDERS_VALUE ? all : all.filter(match => match.org === currentOrg);
    
    if (rows.length === 0){
      const colspan = (currentOrg === ALL_LADDERS_VALUE) ? '6' : '5';
      const message = currentOrg === ALL_LADDERS_VALUE ? 'No completed challenges yet.' : `No completed challenges for ${currentOrg}.`;
      tb.innerHTML = `<tr><td colspan="${colspan}" class="muted">${message}</td></tr>`;
      if (completedThead) completedThead.style.display = 'none';
      return;
    }
    if (completedThead) completedThead.style.display = '';
    rows.forEach((match)=>{
      const orgLabel = currentOrg === ALL_LADDERS_VALUE ? (match._org || '') : (currentOrg || '');
      const chalName = match.challengerName || (window.rosterAll || []).find(r => String(r.id)===String(match.challengerRid))?.name || `#${match.challengerRid||''}`;
      const defName  = match.defenderName   || (window.rosterAll || []).find(r => String(r.id)===String(match.defenderRid))?.name   || `#${match.defenderRid||''}`;
      const winnerName = match.winner === 'C' ? chalName : (match.winner === 'D' ? defName : (match.winnerName || ''));
      let scoreText = '—';
      if (match.isForfeit){
        scoreText = `Forfeit (${winnerName || 'winner'})`;
      } else {
        const chalScoreVal = Number(match.challenger_score);
        const defScoreVal = Number(match.defender_score);
        if (Number.isFinite(chalScoreVal) && Number.isFinite(defScoreVal)){
          scoreText = `${chalScoreVal} – ${defScoreVal}`;
        }
      }
      const recordedIso = match.recordedAtISO || match.createdAtISO;
      const recorded = recordedIso ? new Date(recordedIso).toLocaleDateString() : '—';
      
      // Get completion date from completedAt field
      const completedIso = match.completedAt;
      const dateCompleted = completedIso ? new Date(completedIso).toLocaleDateString() : '—';
      
      // Determine winner highlighting
      const chalIsWinner = match.winner === 'C';
      const defIsWinner = match.winner === 'D';
      
      const tr = document.createElement('tr');
      const ladderColumn = (currentOrg === ALL_LADDERS_VALUE) ? `<td class="hide-mobile">${escapeHtml(orgLabel)}</td>` : '';
      tr.innerHTML = `
        ${ladderColumn}
        <td class="${chalIsWinner ? 'winner-highlight' : ''}">${escapeHtml(chalName)}</td>
        <td class="${defIsWinner ? 'winner-highlight' : ''}">${escapeHtml(defName)}</td>
        <td>${escapeHtml(scoreText)}</td>
        <td>${escapeHtml(dateCompleted)}</td>
        <td>${escapeHtml(recorded)}</td>
        <td class="no-print">
          <div class="actions">
            ${IS_ADMIN && ADMIN_TOOLS ? `<button class="button action" data-act="cancel-completed" data-id="${match.id}" data-org="${escapeHtml(orgLabel)}" aria-label="Cancel this completed challenge">Cancel</button>` : ''}
          </div>
        </td>
      `;
      tb.appendChild(tr);
    });
  }

  // ---- Mobile Card Rendering Functions ----
  async function renderMobileCards() {
    await renderLeaderboardMobileCards();
    renderPendingMobileCards();
    renderCompletedMobileCards();
    renderLadderManagementMobileCards();
    renderPlayerManagementMobileCards();
    renderChallengeMobileCards();
  }

  async function renderLeaderboardMobileCards() {
    const container = document.querySelector('#leaderboard-mobile-cards');
    if (!container) return;
    
    container.innerHTML = '';
    
    // Use same logic as renderBoard() for consistency
    if (currentOrg === ALL_LADDERS_VALUE) { 
      container.innerHTML = '<p class="text-center text-muted">Pick a ladder in the header.</p>';
      return;
    }
    
    // Use cached data if available, otherwise fetch fresh (same as renderBoard)
    let rows = [];
    if (ui.players && ui.players.length > 0) {
      rows = ui.players;
    } else {
      const slug = toSlug(currentOrg);
      const resp = await apiGet(`players.php?ladder=${slug}`);
      rows = (resp.players || []).map(p => ({ ...p, org: currentOrg }));
    }

    if (!Array.isArray(rows) || rows.length === 0){
      container.innerHTML = '<p class="text-center text-muted">No members found yet.</p>';
      return;
    }

    rows.forEach(p => {
      const rankText = (p.rank == null ? 'N/R' : p.rank);
      const card = document.createElement('div');
      card.className = 'mobile-card';
      
      card.innerHTML = `
        <div class="mobile-card-header">
          #${rankText} - ${escapeHtml(p.name || 'Unknown')}
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Points:</span>
          <span class="mobile-card-value">${p.points || 0}</span>
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Wins (M):</span>
          <span class="mobile-card-value">${p.wins_m || 0}</span>
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Losses (M):</span>
          <span class="mobile-card-value">${p.losses_m || 0}</span>
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Matches:</span>
          <span class="mobile-card-value">${p.matches || 0}</span>
        </div>
      `;
      
      container.appendChild(card);
    });
  }

  function renderPendingMobileCards() {
    const container = document.querySelector('#pending-mobile-cards');
    if (!container) return;
    
    container.innerHTML = '';
    
    // Use same logic as renderPending() for consistency
    if (currentOrg === ALL_LADDERS_VALUE) {
      container.innerHTML = '<p class="text-center text-muted">Pick a ladder in the header.</p>';
      return;
    }

    const all = Array.isArray(ui.pending) ? ui.pending : [];
    const completedMatchIds = new Set((ui.completed || []).map(match => match.challenge_id || match.id));
    const filtered = all.filter(challenge => {
      const matchesOrg = challenge.org === currentOrg;
      const isCompleted = completedMatchIds.has(challenge.id);
      return matchesOrg && !isCompleted;
    });

    if (filtered.length === 0) {
      container.innerHTML = `<p class="text-center text-muted">No active challenges for ${currentOrg}.</p>`;
      return;
    }

    // Use same findRosterById function as desktop
    const findRosterById = (rid)=> {
      const found = (window.rosterAll || []).find(r => String(r.id)===String(rid));
      if (!found) {
        // console.warn('Player not found in roster:', rid);
      }
      return found;
    };

    filtered.forEach(challenge => {
      // Use same name lookup logic as desktop
      const chName = (findRosterById(challenge.challengerRid)?.name) || '?';
      const dfName = (findRosterById(challenge.defenderRid)?.name) || '?';
      
      const createdRaw = challenge.createdAtISO ? new Date(challenge.createdAtISO) : null;
      const created = createdRaw && !Number.isNaN(createdRaw.getTime()) ? createdRaw : null;
      const isScheduled = challenge.scheduledAt && challenge.scheduledAt.trim() !== '';
      
      const card = document.createElement('div');
      card.className = 'mobile-card';
      
      card.innerHTML = `
        <div class="mobile-card-header">
          Challenge: ${escapeHtml(chName)} vs ${escapeHtml(dfName)}
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Created:</span>
          <span class="mobile-card-value">${created ? created.toLocaleDateString() : '—'}</span>
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Scheduled:</span>
          <span class="mobile-card-value">${isScheduled ? escapeHtml(challenge.scheduledAt) : 'Not set'}</span>
        </div>
        <div class="mobile-card-actions">
          ${IS_ADMIN && ADMIN_TOOLS ? `
            <button class="button action" data-act="forfeit" data-id="${challenge.id}" data-org="${escapeHtml(challenge.org)}">Forfeit</button>
            <button class="button action" data-act="record" data-id="${challenge.id}" data-org="${escapeHtml(challenge.org)}">Record</button>
          ` : ''}
        </div>
      `;
      
      container.appendChild(card);
    });
  }

  function renderCompletedMobileCards() {
    const container = document.querySelector('#completed-mobile-cards');
    if (!container) return;
    
    container.innerHTML = '';
    
    // Use same logic as renderCompleted() for consistency
    const all = Array.isArray(ui.completed) ? ui.completed : [];
    const rows = currentOrg === ALL_LADDERS_VALUE ? all : all.filter(match => match.org === currentOrg);
    
    if (rows.length === 0) {
      const message = currentOrg === ALL_LADDERS_VALUE ? 'No completed challenges yet.' : `No completed challenges for ${currentOrg}.`;
      container.innerHTML = `<p class="text-center text-muted">${message}</p>`;
      return;
    }

    rows.forEach(match => {
      // Use same name lookup logic as desktop
      const chalName = match.challengerName || (window.rosterAll || []).find(r => String(r.id)===String(match.challengerRid))?.name || `#${match.challengerRid||''}`;
      const defName = match.defenderName || (window.rosterAll || []).find(r => String(r.id)===String(match.defenderRid))?.name || `#${match.defenderRid||''}`;
      const winnerName = match.winner === 'C' ? chalName : (match.winner === 'D' ? defName : (match.winnerName || ''));
      
      // Use same score logic as desktop
      let scoreText = '—';
      if (match.isForfeit){
        scoreText = `Forfeit (${winnerName || 'winner'})`;
      } else {
        const chalScoreVal = Number(match.challenger_score);
        const defScoreVal = Number(match.defender_score);
        if (Number.isFinite(chalScoreVal) && Number.isFinite(defScoreVal)){
          scoreText = `${chalScoreVal} – ${defScoreVal}`;
        }
      }
      
      const orgLabel = currentOrg === ALL_LADDERS_VALUE ? (match._org || '') : (currentOrg || '');
      const dateCompletedRaw = match.dateCompletedISO ? new Date(match.dateCompletedISO) : null;
      const dateCompleted = dateCompletedRaw && !Number.isNaN(dateCompletedRaw.getTime()) ? dateCompletedRaw : null;
      const recordedRaw = match.recordedISO ? new Date(match.recordedISO) : null;
      const recorded = recordedRaw && !Number.isNaN(recordedRaw.getTime()) ? recordedRaw : null;
      
      const card = document.createElement('div');
      card.className = 'mobile-card';
      
      card.innerHTML = `
        <div class="mobile-card-header">
          Winner: ${escapeHtml(winnerName)}
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Match:</span>
          <span class="mobile-card-value">${escapeHtml(chalName)} vs ${escapeHtml(defName)}</span>
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Score:</span>
          <span class="mobile-card-value">${escapeHtml(scoreText)}</span>
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Completed:</span>
          <span class="mobile-card-value">${dateCompleted ? dateCompleted.toLocaleDateString() : '—'}</span>
        </div>
        <div class="mobile-card-actions">
          ${IS_ADMIN && ADMIN_TOOLS ? `
            <button class="button action" data-act="cancel-completed" data-id="${match.id}" data-org="${escapeHtml(orgLabel)}">Cancel</button>
          ` : ''}
        </div>
      `;
      
      container.appendChild(card);
    });
  }

  function renderLadderManagementMobileCards() {
    const container = document.querySelector('#ladderManagement-mobile-cards');
    if (!container) return;
    
    container.innerHTML = '';
    
    // Get ladders data from the existing table
    const laddersBody = document.querySelector('#laddersBody');
    if (!laddersBody || !laddersBody.children.length) {
      container.innerHTML = '<p class="text-center text-muted">No ladders found.</p>';
      return;
    }
    
    // Convert table rows to mobile cards
    Array.from(laddersBody.children).forEach(row => {
      const cells = row.querySelectorAll('td');
      if (cells.length === 0) return;
      
      const nameCell = cells[0];
      const slugCell = cells[1];
      const playersCell = cells[2];
      const actionsCell = cells[cells.length - 1];
      
      const card = document.createElement('div');
      card.className = 'mobile-card';
      
      card.innerHTML = `
        <div class="mobile-card-header">
          ${nameCell.innerHTML}
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Slug:</span>
          <span class="mobile-card-value">${slugCell.textContent || '—'}</span>
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Players:</span>
          <span class="mobile-card-value">${playersCell.textContent || '0'}</span>
        </div>
        <div class="mobile-card-actions">
          ${actionsCell.innerHTML}
        </div>
      `;
      
      container.appendChild(card);
    });
  }

  function renderPlayerManagementMobileCards() {
    const container = document.querySelector('#playerManagement-mobile-cards');
    if (!container) return;
    
    container.innerHTML = '';
    
    // Get players data from the existing table
    const playersBody = document.querySelector('#playersBody');
    if (!playersBody || !playersBody.children.length) {
      container.innerHTML = '<p class="text-center text-muted">No players found.</p>';
      return;
    }
    
    // Convert table rows to mobile cards
    Array.from(playersBody.children).forEach(row => {
      const cells = row.querySelectorAll('td');
      if (cells.length === 0) return;
      
      const nameCell = cells[0];
      const ladderCell = cells[1];
      const emailCell = cells[2];
      const phoneCell = cells[3];
      const notesCell = cells[4];
      const statusCell = cells[5];
      const actionsCell = cells[cells.length - 1];
      
      // Add null checks to prevent errors
      if (!nameCell) return;
      
      const card = document.createElement('div');
      card.className = 'mobile-card';
      
      card.innerHTML = `
        <div class="mobile-card-header">
          ${nameCell.innerHTML || '—'}
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Ladder:</span>
          <span class="mobile-card-value">${ladderCell?.textContent || '—'}</span>
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Email:</span>
          <span class="mobile-card-value">${emailCell?.textContent || '—'}</span>
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Phone:</span>
          <span class="mobile-card-value">${phoneCell?.textContent || '—'}</span>
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Notes:</span>
          <span class="mobile-card-value">${notesCell?.textContent || '—'}</span>
        </div>
        <div class="mobile-card-row">
          <span class="mobile-card-label">Status:</span>
          <span class="mobile-card-value">${statusCell?.innerHTML || '—'}</span>
        </div>
        <div class="mobile-card-actions">
          ${actionsCell?.innerHTML || ''}
        </div>
      `;
      
      container.appendChild(card);
    });
  }

  function renderChallengeMobileCards() {
    const container = document.querySelector('#challenge-mobile-cards');
    if (!container) return;
    
    container.innerHTML = '';
    
    // For the challenge section, we'll show the form elements in a mobile-friendly way
    const challengerSelect = document.querySelector('#challengerSel');
    const defenderSelect = document.querySelector('#defenderSel');
    const createBtn = document.querySelector('#createChallengeBtn');
    const challengeMsg = document.querySelector('#challengeMsg');
    
    if (!challengerSelect || !defenderSelect || !createBtn) return;
    
    const card = document.createElement('div');
    card.className = 'mobile-card';
    
    card.innerHTML = `
      <div class="mobile-card-header">
        Create a Challenge
      </div>
      <div class="mobile-card-row">
        <span class="mobile-card-label">Challenger:</span>
        <span class="mobile-card-value">${challengerSelect.options[challengerSelect.selectedIndex]?.text || 'Select challenger'}</span>
      </div>
      <div class="mobile-card-row">
        <span class="mobile-card-label">Defender:</span>
        <span class="mobile-card-value">${defenderSelect.options[defenderSelect.selectedIndex]?.text || 'Select defender'}</span>
      </div>
      ${challengeMsg && challengeMsg.textContent ? `
        <div class="mobile-card-row">
          <span class="mobile-card-label">Status:</span>
          <span class="mobile-card-value">${challengeMsg.textContent}</span>
        </div>
      ` : ''}
      <div class="mobile-card-actions">
        <button class="button primary" onclick="document.querySelector('#createChallengeBtn').click()">Create Challenge</button>
      </div>
    `;
    
    container.appendChild(card);
  }

  async function renderAll(){ 
    // Ensure we have fresh data before rendering
    if (currentOrg !== ALL_LADDERS_VALUE && (!ui.players.length && !ui.pending.length && !ui.completed.length)) {
      await fetchState();
    }
    await renderBoard(); 
    await renderSelects(); 
    renderPending(); 
    renderCompleted(); 
    await renderLadderManagement(); 
    await renderPlayerManagement(); 
    await renderMobileCards(); 
  }

  // ---- header & controls ----
  async function populateOrgSelect(){
  const menu = document.querySelector('#orgDropdownMenu');
  if (!menu) {
    console.error('orgDropdownMenu not found');
    return;
  }

  let names = [];
  try {

    const resp = await apiGet('ladders.php'); // DB-first
    names = (resp.ladders || []).map(l => l.name);

  } catch (e) {
    console.error('Error loading ladders for dropdown:', e);
    // No fallback needed - just show empty dropdown
    names = [];
  }

  const items = [];
  // Always add "All Ladders" option for admin interface
    items.push(`<button class="dropdown-item" data-org-value="__ALL__">All Ladders</button>`);
  if (names.length) {

    items.push(...names.map(n => `<button class="dropdown-item" data-org-value="${escapeHtml(n)}">${escapeHtml(n)}</button>`));
  } else {

    items.push('<span class="dropdown-item disabled">— No ladders found —</span>');
  }
  menu.innerHTML = items.join('');
}

  function wire(){
    // Wire ladder dropdown functionality
    const orgDropdownMenu = document.querySelector('#orgDropdownMenu');
    const orgDropdownText = document.querySelector('#orgDropdownText');
    const orgDropdownToggle = document.querySelector('#orgDropdownToggle');

    // Add click handler for dropdown toggle
    if (orgDropdownToggle && orgDropdownMenu) {
      // Remove any existing listeners to prevent duplicates
      orgDropdownToggle.removeEventListener('click', handleDropdownToggle);
      
      // Add the click handler
      orgDropdownToggle.addEventListener('click', handleDropdownToggle);

    }
    
    function handleDropdownToggle(e) {

      e.preventDefault();
      e.stopPropagation();
      
      // Always open the dropdown when clicked, regardless of current state
      orgDropdownMenu.classList.add('open');

    }
    
    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#orgDropdownToggle') && !e.target.closest('#orgDropdownMenu')) {
        orgDropdownMenu?.classList.remove('open');
      }
    });
    
    if (orgDropdownMenu) {
      orgDropdownMenu.addEventListener('click', async (e) => {
        if (e.target.classList.contains('dropdown-item') && !e.target.classList.contains('disabled')) {
          const orgValue = e.target.getAttribute('data-org-value');
          const orgText = e.target.textContent;
          
          // Update the dropdown text
          if (orgDropdownText) {
            orgDropdownText.textContent = orgText;
          }
          
          // Close the dropdown
          const dropdown = orgDropdownMenu.closest('.dropdown');
          if (dropdown) {
            dropdown.classList.remove('open');
          }
          
          // Save to localStorage and update current org
          try{ 
            if(orgValue && orgValue !== ALL_LADDERS_VALUE) localStorage.setItem('EBL_LAST_ORG', orgValue);
          }catch(_){ }
          
          currentOrg = orgValue || ALL_LADDERS_VALUE;
          window.currentOrg = currentOrg; // Set as global variable

          await fetchState(); 
          await renderAll();
        }
      });
    }

    // Wire dropdown functionality
    document.querySelectorAll('.dropdown-toggle').forEach(toggle => {
      toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const dropdown = toggle.closest('.dropdown');
        const isOpen = dropdown.classList.contains('open');
        
        // Close all other dropdowns
        document.querySelectorAll('.dropdown').forEach(d => d.classList.remove('open'));
        
        // Toggle current dropdown
        if (!isOpen) {
          dropdown.classList.add('open');
          toggle.setAttribute('aria-expanded', 'true');
        } else {
          dropdown.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });

      // Keyboard navigation
      toggle.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle.click();
        }
      });
    });

    // Close dropdowns when clicking outside
    document.addEventListener('click', () => {
      document.querySelectorAll('.dropdown').forEach(d => {
        d.classList.remove('open');
        d.querySelector('.dropdown-toggle').setAttribute('aria-expanded', 'false');
      });
    });

    // Close dropdowns on escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.dropdown').forEach(d => {
          d.classList.remove('open');
          d.querySelector('.dropdown-toggle').setAttribute('aria-expanded', 'false');
        });
      }
    });

    // Handle email link clicks and keyboard events
    document.addEventListener('click', (e) => {

      if (e.target.classList.contains('email-link')) {
        e.preventDefault();
        const email = e.target.getAttribute('data-email');

        if (email) {

          showEmailTooltip(email, e.target);
        } else {

        }
      }
    });

    // Handle keyboard events for email links
    document.addEventListener('keydown', (e) => {
      if (e.target.classList.contains('email-link') && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const email = e.target.getAttribute('data-email');
        if (email) {
          showEmailTooltip(email, e.target);
        }
      }
    });

    // Handle scheduled datetime changes
    document.addEventListener('change', async (e) => {
      if (e.target.classList.contains('scheduled-input')) {
        const challengeId = e.target.getAttribute('data-challenge-id');
        const scheduledValue = e.target.value;
        
        if (challengeId) {
          try {
            // Update the challenge in the database
            const updateData = {
              op: 'update',
              id: parseInt(challengeId),
              status: 'scheduled',
              scheduled_at: scheduledValue ? scheduledValue + 'T00:00:00.000Z' : null
            };

            const response = await apiPost('challenges.php', updateData);

            showUserMessage('Match scheduled updated', 'success');
            
            // Refresh the pending challenges section to update helper text

            await fetchState();

            renderPending();
          } catch (error) {
            console.error('Error updating challenge schedule:', error);
            showUserMessage('Error updating schedule: ' + error.message, 'error');
          }
        }
      }
    });

    // Handle completed datetime changes
    document.addEventListener('change', async (e) => {
      if (e.target.classList.contains('completed-input')) {
        const challengeId = e.target.getAttribute('data-challenge-id');
        const completedValue = e.target.value;
        
        if (challengeId) {
          try {
            // Validate completed date is not earlier than scheduled date
            const row = e.target.closest('tr');
            const scheduledInput = row.querySelector('input.scheduled-input');
            
            if (completedValue && scheduledInput && scheduledInput.value) {
              const scheduledDate = new Date(scheduledInput.value);
              const completedDate = new Date(completedValue);
              
              if (completedDate < scheduledDate) {
                showUserMessage('Completion date cannot be earlier than scheduled date', 'error');
                e.target.value = ''; // Clear the invalid date
                return;
              }
            }
            
            // Update the challenge in the database
            const updateData = {
              op: 'update',
              id: parseInt(challengeId),
              status: 'scheduled',
              completed_at: completedValue ? completedValue + 'T00:00:00.000Z' : null
            };

            const response = await apiPost('challenges.php', updateData);

            showUserMessage('Completion date updated', 'success');
            
            // Refresh the pending challenges section
            await fetchState();
            renderPending();
          } catch (error) {
            console.error('Error updating completion date:', error);
            showUserMessage('Error updating completion date: ' + error.message, 'error');
          }
        }
      }
    });

    document.querySelector('#exportCsv')?.addEventListener('click', async () => await exportCSV());
    const exportJsonBtn = document.querySelector('#exportJson');
    if (exportJsonBtn){
      exportJsonBtn.addEventListener('click', async (e)=>{
        // Use CSV export instead of JSON - it uses database data
        await exportCSV();
      });
    }
    document.querySelector('#printBtn')?.addEventListener('click', ()=>window.print());
    
    // Hamburger menu functionality
    const hamburgerToggle = document.querySelector('#hamburgerToggle');
    const mobileMenu = document.querySelector('#mobileMenu');
    
    if (hamburgerToggle && mobileMenu) {
      hamburgerToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        mobileMenu.classList.toggle('show');
      });
      
      // Close mobile menu when clicking outside
      document.addEventListener('click', (e) => {
        if (!hamburgerToggle.contains(e.target) && !mobileMenu.contains(e.target)) {
          mobileMenu.classList.remove('show');
        }
      });
      
      // Wire mobile menu items to their desktop counterparts
      document.querySelector('#mobileRules')?.addEventListener('click', () => {
        mobileMenu.classList.remove('show');
        document.querySelector('#openRules')?.click();
      });
      
      document.querySelector('#mobileExportCsv')?.addEventListener('click', () => {
        mobileMenu.classList.remove('show');
        document.querySelector('#exportCsv')?.click();
      });
      
      document.querySelector('#mobileExportJson')?.addEventListener('click', () => {
        mobileMenu.classList.remove('show');
        document.querySelector('#exportJson')?.click();
      });
      
      document.querySelector('#mobilePrint')?.addEventListener('click', () => {
        mobileMenu.classList.remove('show');
        document.querySelector('#printBtn')?.click();
      });
      
      document.querySelector('#mobileImportJson')?.addEventListener('click', () => {
        mobileMenu.classList.remove('show');
        document.querySelector('#importJsonBtn')?.click();
      });

      document.querySelector('#mobileReset')?.addEventListener('click', () => {
        mobileMenu.classList.remove('show');
        document.querySelector('#resetBtn')?.click();
      });
    }
    
    // Ladder Management Event Handlers
    const addLadderBtn = document.querySelector('#addLadderBtn');
    if (addLadderBtn) addLadderBtn.addEventListener('click', () => showLadderModal());
    
    const refreshLaddersBtn = document.querySelector('#refreshLaddersBtn');
    if (refreshLaddersBtn) refreshLaddersBtn.addEventListener('click', () => renderLadderManagement());

    // Ladder Management Table Event Delegation
    const laddersBody = document.querySelector('#laddersBody');
    if (laddersBody) {
      laddersBody.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (!button) return;
        
        const action = button.dataset.action;
        const ladderId = button.dataset.ladderId;
        
        if (action === 'edit') {
          showLadderModal(ladderId);
        } else if (action === 'delete') {
          deleteLadderConfirm(ladderId);
        }
      });
    }
    
    const ladderModalClose = document.querySelector('#ladderModalClose');
    if (ladderModalClose) ladderModalClose.addEventListener('click', () => {
      document.querySelector('#ladderModal').style.display = 'none';
    });
    
    const ladderModalCancel = document.querySelector('#ladderModalCancel');
    if (ladderModalCancel) ladderModalCancel.addEventListener('click', () => {
      document.querySelector('#ladderModal').style.display = 'none';
    });
    
    const ladderModalSave = document.querySelector('#ladderModalSave');
    if (ladderModalSave) ladderModalSave.addEventListener('click', saveLadder);

    // Add real-time validation clearing for ladder form
    const ladderEmailField = document.querySelector('#ladderEmail');
    const ladderPhoneField = document.querySelector('#ladderPhone');
    if (ladderEmailField) {
      ladderEmailField.addEventListener('input', () => clearValidationError('ladderEmail'));
    }
    if (ladderPhoneField) {
      ladderPhoneField.addEventListener('input', () => clearValidationError('ladderPhone'));
    }
    
    // Player Management Event Handlers
    const addPlayerBtn = document.querySelector('#addPlayerBtn');
    if (addPlayerBtn) addPlayerBtn.addEventListener('click', async () => await showPlayerModal());
    
    const refreshPlayersBtn = document.querySelector('#refreshPlayersBtn');
    if (refreshPlayersBtn) refreshPlayersBtn.addEventListener('click', () => renderPlayerManagement());
    
    // Player Management Table Event Delegation
    const playersBody = document.querySelector('#playersBody');
    if (playersBody) {
      playersBody.addEventListener('click', async (e) => {
        const button = e.target.closest('button');
        if (!button) return;
        
        const action = button.dataset.action;
        const playerId = button.dataset.playerId;
        
        if (action === 'edit') {
          await showPlayerModal(playerId);
        } else if (action === 'delete') {
          await deletePlayerConfirm(playerId);
        }
      });
    }
    
    const playerModalClose = document.querySelector('#playerModalClose');
    if (playerModalClose) playerModalClose.addEventListener('click', () => {
      document.querySelector('#playerModal').style.display = 'none';
    });
    
    const playerModalCancel = document.querySelector('#playerModalCancel');
    if (playerModalCancel) playerModalCancel.addEventListener('click', () => {
      document.querySelector('#playerModal').style.display = 'none';
    });
    
    const playerModalSave = document.querySelector('#playerModalSave');
    if (playerModalSave) playerModalSave.addEventListener('click', savePlayer);

    // Add real-time validation clearing for player form
    const playerEmailField = document.querySelector('#playerEmail');
    const playerPhoneField = document.querySelector('#playerPhone');
    if (playerEmailField) {
      playerEmailField.addEventListener('input', () => clearValidationError('playerEmail'));
    }
    if (playerPhoneField) {
      playerPhoneField.addEventListener('input', () => clearValidationError('playerPhone'));
    }
    
    // CSV Import Event Handlers
    const importCsvBtn = document.querySelector('#importCsvBtn');
    const importCsvInput = document.querySelector('#importCsvInput');
    if (importCsvBtn && importCsvInput) {
      importCsvBtn.addEventListener('click', () => importCsvInput.click());
      
      importCsvInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        try {
          // Validate file before processing
          validateFileUpload(file);
          
          showUserMessage('Processing CSV file...', 'info');
          const csvPlayers = await parseCsvFile(file);
          
          if (csvPlayers.length === 0) {
            showUserMessage('No valid players found in CSV file', 'error');
            return;
          }
          
          const results = await importPlayersFromCsv(csvPlayers);
          showCsvImportResults(results);
          
        } catch (error) {
          showUserMessage('Error importing CSV: ' + error.message, 'error');
        }
        
        // Clear the input so the same file can be selected again
        e.target.value = '';
      });
    }

    // Close modal when clicking outside
    const ladderModal = document.querySelector('#ladderModal');
    if (ladderModal) {
      ladderModal.addEventListener('click', (e) => {
        if (e.target === ladderModal) {
          ladderModal.style.display = 'none';
        }
      });
    }
    
    const playerModal = document.querySelector('#playerModal');
    if (playerModal) {
      playerModal.addEventListener('click', (e) => {
        if (e.target === playerModal) {
          playerModal.style.display = 'none';
        }
      });
    }

    const resetBtn = document.querySelector('#resetBtn');
    if (resetBtn) resetBtn.addEventListener('click', async ()=>{
      if (!currentOrg || currentOrg===ALL_LADDERS_VALUE){ alert('Select a ladder first.'); return; }
      if (!confirm(`This will clear players and challenges for "${currentOrg}". Continue?`)) return;
      await api('ebl_reset_board',{ org: currentOrg }); await fetchState(); renderAll();
    });

    const boardBody = document.querySelector('#boardBody');
    if (boardBody) boardBody.addEventListener('click', async (e)=>{
      const btn = e.target.closest('button'); if(!btn) return;
      const act = btn.dataset.act;
      if (act==='remove'){
        await api('ebl_remove_player',{ org: currentOrg, rid: btn.dataset.rid });
        await fetchState(); renderAll();
      }
    });

    const pendingBody = document.querySelector('#pendingBody');
    if (pendingBody) pendingBody.addEventListener('click', async (e)=>{
      const btn = e.target.closest('button'); if(!btn) return;
      const act = btn.dataset.act; const id = btn.dataset.id;
      try{
        if (act==='cancel'){ 
          const org = btn.dataset.org || currentOrg; 

          await api('ebl_cancel_challenge',{ org, challengeId: id }); 
          showUserMessage('Challenge cancelled successfully', 'success');
        }
        else if (act==='record'){ 
          const row = btn.closest('tr');
          const org = btn.dataset.org || currentOrg;
          const challengerRid = btn.dataset.chal;
          const defenderRid = btn.dataset.def;

          // Use the per-row numeric inputs (treated as points/games for this match)
          const chInput = row.querySelector('input[data-role="chScore"]');
          const dfInput = row.querySelector('input[data-role="dfScore"]');
          const completedDateInput = row.querySelector('input[data-role="completedDate"]');

          if (!chInput || !dfInput) {
            showUserMessage('Score inputs not found', 'error');
            return;
          }
          
          // Validate completed date is required
          if (!completedDateInput || !completedDateInput.value || completedDateInput.value.trim() === '') {
            showUserMessage('Completion date is required', 'error');
            return;
          }

          const chVal = parseInt(chInput.value) || 0;
          const dfVal = parseInt(dfInput.value) || 0;

          if (chVal === dfVal) {
            showUserMessage('Scores cannot be tied', 'error');
            return;
          }

          const winner = (chVal > dfVal) ? 'C' : 'D';

          try{

            const result = await api('ebl_record_challenge',{ 
              org, 
              challengeId: id, 
              winner, 
              challengerRid: challengerRid,
              defenderRid: defenderRid,
              isForfeit: false, 
              challengerScore: chVal, 
              defenderScore: dfVal,
              completedAt: completedDateInput.value
            });

            showUserMessage('Match recorded successfully!', 'success');
            
            // Refresh the leaderboard and all data after successful recording

            // Clear UI state to force fresh data
            ui.pending = [];
            ui.completed = [];
            ui.players = [];
            ui.roster = [];
            
            // Longer delay to ensure database transaction is fully committed
            await new Promise(resolve => setTimeout(resolve, 500));
            
            await fetchState();

            renderAll();
          } catch (error) {
            console.error('Failed to record challenge - Full error:', error);
            showUserMessage('Failed to record challenge: ' + error.message, 'error');
          }
        }
        else if (act==='forfeit'){ 
          const org = btn.dataset.org || currentOrg; 

          await api('ebl_forfeit_challenge',{ org, challengeId: id }); 
          showUserMessage('Challenge forfeited successfully', 'success');
        }

        await fetchState(); 
        renderAll();
      }catch(err){ 
        console.error('Error cancelling challenge:', err);
        showUserMessage('Failed to cancel challenge: ' + err.message, 'error');
      }
    });

    const recordOutcomesBody = document.querySelector('#recordOutcomesBody');
    if (recordOutcomesBody) recordOutcomesBody.addEventListener('click', async (e)=>{
      const btn = e.target.closest('button'); if(!btn) return;
      const act = btn.dataset.act; const id = btn.dataset.id;
      try{
        if (act==='cancel'){ 
          const org = btn.dataset.org || currentOrg; 

          await api('ebl_cancel_challenge',{ org, challengeId: id }); 
          showUserMessage('Challenge cancelled successfully', 'success');
        }
        else if (act==='forfeit'){
          const sel = recordOutcomesBody.querySelector(`select[data-id="${id}"][data-role="winnerSel"]`);
  const org = btn.dataset.org || sel?.dataset?.org || currentOrg;
  let winner = null;

  if (sel && sel.value) {
    const winVal = sel.value;
    if (winVal === 'C') {
      winner = 'C';
    } else if (winVal.startsWith('RID:') || winVal.startsWith('PR:')) {
      const chosenRid = winVal.replace(/^PR:|^RID:/, '');
      const chalRid = sel?.dataset?.chal;
      winner = (String(chosenRid) === String(chalRid)) ? 'C' : 'D';
    } else if (winVal === 'D') {
      winner = 'D';
    }
  }

  if (!winner) {
    const who = prompt('Who forfeited? Enter "C" for Challenger or "D" for Defender');
    if (!who) return;
    const forfeiter = String(who).trim().toUpperCase();
    if (forfeiter !== 'C' && forfeiter !== 'D') return;
    winner = (forfeiter === 'C') ? 'D' : 'C';
  }

  await api('ebl_record_challenge', { org, challengeId: id, winner, isForfeit: true });
}
      }catch(err){ 
        console.error('Error in recordOutcomesBody:', err);
        showUserMessage('Operation failed: ' + err.message, 'error');
      }
    });

    // Completed challenges event handler
    const completedBody = document.querySelector('#completedBody');
    if (completedBody) completedBody.addEventListener('click', async (e)=>{
      const btn = e.target.closest('button'); if(!btn) return;
      const act = btn.dataset.act; const id = btn.dataset.id;
      
      if (act === 'cancel-completed') {
        const org = btn.dataset.org || currentOrg;
        
        // Get match details for confirmation
        const match = ui.completed.find(m => String(m.id) === String(id));
        if (!match) {
          showUserMessage('Match not found', 'error');
          return;
        }
        
        const chalName = match.challengerName || 'Unknown';
        const defName = match.defenderName || 'Unknown';
        const winnerName = match.winner === 'C' ? chalName : (match.winner === 'D' ? defName : 'Unknown');
        
        // Confirmation dialog
        const confirmed = confirm(
          `Are you sure you want to cancel this completed match?\n\n` +
          `Challenger: ${chalName}\n` +
          `Defender: ${defName}\n` +
          `Winner: ${winnerName}\n\n` +
          `This will reverse all stat changes and remove the match from history.`
        );
        
        if (!confirmed) return;
        
        try {

          const result = await api('ebl_cancel_completed_challenge', { org, challengeId: id });

          showUserMessage('Completed challenge cancelled successfully', 'success');
          await fetchState();
          await renderAll();
        } catch (err) {
          console.error('Failed to cancel completed challenge:', err);
          showUserMessage('Failed to cancel challenge: ' + err.message, 'error');
        }
      }
    });

    // Rules modal
const openRules = document.querySelector('#openRules');
if (openRules) {
  openRules.addEventListener('click', function(e) {
    e.preventDefault();
    window.open('rules.html', 'rules', 'width=500,height=500,resizable=yes,scrollbars=yes');
  });
}

// Create-a-Challenge wiring
const createBtn = document.querySelector('#createChallengeBtn');
if (createBtn) {
  createBtn.addEventListener('click', async () => {
    // must be on a single org (not All Orgs)
    if (!currentOrg || currentOrg === ALL_LADDERS_VALUE) {
      showUserMessage('Select a ladder first from the dropdown.', 'error');
      return;
    }
    
    const chalSel = document.querySelector('#challengerSel');
    const defSel  = document.querySelector('#defenderSel');
    const chal = chalSel && chalSel.value;
    const def  = defSel && defSel.value;
    
    try {
      // Validate challenge data
      validateChallengeData(chal, def);
      
      const rankedCount = ui.players.length;
      
      const result = await api('ebl_create_challenge', {
        org: currentOrg,
        challengerRid: String(chal),
        defenderRid: String(def),
        seed: rankedCount === 0
      });

      showUserMessage('Challenge created successfully!', 'success');
      
      // Clear form draft since challenge was created successfully
      clearDraftForm('challenge');
      
      // Reset form
      chalSel.value = '';
      defSel.innerHTML = '<option value="">Defender…</option>';

      await fetchState();

      await renderAll();

    } catch (e) {
      console.error('Failed to create challenge:', e);
      const errorMsg = e.message || 'Could not create challenge.';
      showUserMessage(errorMsg, 'error');
    }
  });
}

// Clear Leaderboard button removed - use Reset button instead

    const importBtn = document.querySelector('#importJsonBtn');
    const importInput = document.querySelector('#importJsonInput');
    if (importBtn && importInput){
      importBtn.addEventListener('click', ()=>importInput.click());
      importInput.addEventListener('change', async (e)=>{
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        
        try {
          // Validate file before processing
          validateFileUpload(file);
          
          const text = await file.text();
          const obj = JSON.parse(text);
          
          // Validate JSON structure
          if (!obj || typeof obj !== 'object') {
            throw new Error('Invalid JSON structure');
          }
          
          // Check if JSON contains expected data structure
          if (!obj.players && !obj.ladders) {
            throw new Error('JSON file must contain "players" or "ladders" data');
          }
          
          // Note: JSON import functionality was removed in favor of CSV import
          // which uses the database APIs for better data integrity
          showUserMessage('JSON import is no longer supported. Please use CSV import instead.', 'warning');
          return;
        } catch(err){
          console.error('Import failed:', err);
          showUserMessage(`Import failed: ${err.message}`, 'error');
        } finally {
          e.target.value = '';
        }
      });
    }

}

  function eblDownloadBlob(blob, filename){
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download=filename;
    document.body.appendChild(a); a.click();
    setTimeout(()=>{ document.body.removeChild(a); URL.revokeObjectURL(url); },0);
  }

  async function exportCSV(){
    try {
      const org = currentOrg === ALL_LADDERS_VALUE ? 'ALL' : (currentOrg || 'unassigned');
      const header = ['Ladder','Rank','Name','Email','Wins','Losses','Wins (Forfeit)','Losses (Forfeit)','Points','Matches'];
      const combinedPlayers = currentOrg === ALL_LADDERS_VALUE ? await buildCombinedPlayers() : ui.players.map(p=>({...p, org: currentOrg}));
      
      // Check if we have any data to export
      if (!combinedPlayers || combinedPlayers.length === 0) {
        showUserMessage('No data available to export', 'warning');
        return;
      }
      
      const rows = combinedPlayers
        .map((p)=>[(p.org||org), (p._isRanked? p.rank : 'N/R'), p.name, (p.email||''), p.wins||0, p.losses||0, p.winsF||0, p.lossesF||0, p.points||0, p.matches||0]);
      const csv = [header, ...rows].map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\r\n');
      const blob = new Blob([csv], {type:'text/csv;charset=utf-8'});
      eblDownloadBlob(blob, `8ball-challenge-ladder-${org.replace(/\s+/g,'_')}-${new Date().toISOString().slice(0,10)}.csv`);
      
      showUserMessage(`Successfully exported ${combinedPlayers.length} players to CSV`, 'success');
    } catch (error) {
      console.error('Export CSV error:', error);
      showUserMessage('Error exporting CSV: ' + error.message, 'error');
    }
  }

  // Mobile card event delegation
  document.addEventListener('click', async (e) => {
    // Handle mobile card button clicks
    if (e.target.matches('#pending-mobile-cards .button') || 
        e.target.matches('#completed-mobile-cards .button') ||
        e.target.matches('#leaderboard-mobile-cards .button')) {
      const btn = e.target;
      const act = btn.dataset.act;
      const id = btn.dataset.id;
      
      if (!act || !id) return;
      
      try {
        if (act === 'cancel') {
          const org = btn.dataset.org || currentOrg;
          await api('ebl_cancel_challenge', { org, challengeId: id });
          showUserMessage('Challenge cancelled successfully', 'success');
        } else if (act === 'forfeit') {
          const org = btn.dataset.org || currentOrg;
          await api('ebl_forfeit_challenge', { org, challengeId: id });
          showUserMessage('Challenge forfeited successfully', 'success');
        } else if (act === 'record') {
          // Handle record action - same as desktop
          showUserMessage('Record functionality - implement modal', 'info');
        } else if (act === 'cancel-completed') {
          const org = btn.dataset.org || currentOrg;
          await api('ebl_cancel_challenge', { org, challengeId: id });
          showUserMessage('Match cancelled successfully', 'success');
        }
        
        await fetchState();
        renderAll();
      } catch (error) {
        console.error('Mobile card action error:', error);
        showUserMessage('Action failed: ' + error.message, 'error');
      }
    }
  });

  // ---- data flow ----
  async function fetchState(){
    try {
      // Fetch data from available endpoints
      if (currentOrg === ALL_LADDERS_VALUE) {
        ui.players = [];
        ui.pending = [];
        ui.completed = [];
        ui.roster = [];
      } else {
        const slug = toSlug(currentOrg);
        
        // Fetch players data
        const playersResp = await apiGet(`players.php?ladder=${slug}`);
        ui.players = (playersResp.players || []).map(p => ({ ...p, org: currentOrg }));
        
        // Fetch challenges data
        const challengesResp = await apiGet(`challenges.php?ladder=${slug}`);
        const allChallenges = (challengesResp.challenges || []).map(c => ({ ...c, org: currentOrg }));
        
        // Separate pending and completed challenges
        ui.pending = allChallenges.filter(c => c.status === 'pending' || c.status === 'scheduled');
        ui.completed = allChallenges.filter(c => c.status === 'completed');
        
        // Use players as roster (they're the same data)
        ui.roster = ui.players;
      }
    } catch (error) {
      console.error('Error fetching state:', error);
      // Fallback to empty arrays
      ui.players = [];
      ui.pending = [];
      ui.completed = [];
      ui.roster = [];
    }
  }

  // ---- shared section toggle helper ----
  function makeToggle(headerId, sectionId, initiallyOpen){
    const header = document.getElementById(headerId);
    const section = document.getElementById(sectionId);
    if (!header || !section) return;
    const show = async ()=>{ 
      section.hidden=false; 
      section.style.display=''; 
      header.classList.add('open'); 
      // If this is the challenge section, populate the dropdowns
      if (sectionId === 'challenge-section') {
        await renderSelects();
      }
    };
    const hide = ()=>{ section.hidden=true;  section.style.display='none'; header.classList.remove('open'); };
    if (initiallyOpen) show(); else hide();
    header.addEventListener('click', async ()=> (section.hidden ? await show() : hide()));
  }

  async function init(){
    try {
      // Initialize ladder management system
      updateActiveLaddersArray();
      
      // Initialize player management system with timeout protection
      console.log('Initializing player management system...');
      window.rosterAll = await Promise.race([
        getAllActivePlayers(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 10000))
      ]);

      if (window.rosterAll?.length > 0) {
        console.log(`Loaded ${window.rosterAll.length} players`);
      } else {
        console.log('No players loaded, continuing with empty roster');
        window.rosterAll = [];
      }
    } catch (error) {
      console.error('Error during initialization:', error);
      // Continue with empty roster instead of freezing
      window.rosterAll = [];
      console.log('Continuing with empty roster due to initialization error');
    }
    
  // Initialize ladder selection first
    populateOrgSelect();
    
    // Update dropdown text for player mode
    if (window.isPlayerMode) {
      const orgDropdownText = document.querySelector('#orgDropdownText');
      if (orgDropdownText) {
        // Use database data instead of localStorage
        const ladders = await getAllLadders();
        if (ladders.length > 0) {
          orgDropdownText.textContent = ladders[0].name; // Set to first available ladder
        } else {
          orgDropdownText.textContent = "No Ladders Available";
        }
      }
    }
    
    // Update dropdown text for ladder manager mode
    if (window.isLadderManagerMode) {
      const orgDropdownText = document.querySelector('#orgDropdownText');
      if (orgDropdownText) {
        // Use database data instead of localStorage
        const ladders = await getAllLadders();
        if (ladders.length > 0) {
          orgDropdownText.textContent = ladders[0].name; // Set to first available ladder
        } else {
          orgDropdownText.textContent = "No Ladders Available";
        }
      }
    }
  
  // Handle ladder manager mode
  if (window.isLadderManagerMode) {
    // Remove admin-only sections for ladder managers
    const ladderManagementSection = document.querySelector('#ladderManagement-toggle');
    if (ladderManagementSection) {
      ladderManagementSection.closest('.card').remove();
    }
    
    // Enable ladder dropdown for ladder managers (they can choose which ladder to manage)
    const orgDropdownContainer = document.querySelector('.org-dropdown');
    if (orgDropdownContainer) {
      orgDropdownContainer.style.display = 'block';
    }
    
    // Hide ladder column headers in tables for ladder managers
    const ladderHeaders = document.querySelectorAll('th.hide-mobile');
    ladderHeaders.forEach(header => {
      if (header.textContent.trim() === 'Ladder') {
        header.style.display = 'none';
      }
    });
    
    // Hide "All Ladders" option for ladder managers
    const allLaddersOption = document.querySelector('[data-org-value="__ALL__"]');
    if (allLaddersOption) {
      allLaddersOption.remove();
    }
    
    // Hide import JSON option for ladder managers
    const importJsonBtn = document.querySelector('#importJsonBtn');
    if (importJsonBtn) {
      importJsonBtn.remove();
    }
    const mobileImportJson = document.querySelector('#mobileImportJson');
    if (mobileImportJson) {
      mobileImportJson.remove();
    }
  }
  
  // Handle player mode
  if (window.isPlayerMode) {
    // Remove admin-only sections for players
    const ladderManagementSection = document.querySelector('#ladderManagement-toggle');
    if (ladderManagementSection) {
      ladderManagementSection.closest('.card').remove();
    }
    
    const playerManagementSection = document.querySelector('#playerManagement-toggle');
    if (playerManagementSection) {
      playerManagementSection.closest('.card').remove();
    }
    
    // Remove the "Record Completed Matches" section for players
    const recordMatchesSection = document.querySelector('section.card');
    if (recordMatchesSection) {
      const recordMatchesHeader = recordMatchesSection.querySelector('h2');
      if (recordMatchesHeader && recordMatchesHeader.textContent.includes('Record Completed Matches')) {
        recordMatchesSection.remove();
      }
    }
    
    // Enable ladder dropdown for players (they can choose which ladder to view)
    const orgDropdownContainer = document.querySelector('.org-dropdown');
    if (orgDropdownContainer) {
      orgDropdownContainer.style.display = 'block';
    }
    
    // Hide "All Ladders" option for players
    const allLaddersOption = document.querySelector('[data-org-value="__ALL__"]');
    if (allLaddersOption) {
      allLaddersOption.remove();
    }
    
    // Hide Tools dropdown for players (no admin functions)
    const toolsDropdown = document.querySelector('.header-actions .dropdown:last-child');
    if (toolsDropdown) {
      toolsDropdown.remove();
    }
    
    // Hide mobile tools menu items for players
    const mobileGenMatches = document.querySelector('#mobileGenMatches');
    if (mobileGenMatches) {
      mobileGenMatches.remove();
    }
    const mobileReset = document.querySelector('#mobileReset');
    if (mobileReset) {
      mobileReset.remove();
    }
    
    // Hide ladder column headers in tables for players
    const ladderHeaders = document.querySelectorAll('th.hide-mobile');
    ladderHeaders.forEach(header => {
      if (header.textContent.trim() === 'Ladder') {
        header.style.display = 'none';
      }
    });
  }
    
    // Check if this is admin interface
    const isAdminInterface = document.querySelector('#orgDropdownToggle') !== null;
    
    // Check for ladder parameter first (for ladder manager mode)
    const urlParams = new URLSearchParams(window.location.search);
    const ladderParam = urlParams.get('ladder');
    
    if (ladderParam) {
      // Any interface with specific ladder parameter
      currentOrg = ladderParam;
      const orgDropdownText = document.querySelector('#orgDropdownText');
      if (orgDropdownText) {
        orgDropdownText.textContent = ladderParam;
      }
      const modeName = window.isLadderManagerMode ? 'Ladder Manager' : 
                      window.isPlayerMode ? 'Player' : 'Admin';
    } else if (isAdminInterface) {
      // Admin interface: Default to "All Ladders"
      currentOrg = ALL_LADDERS_VALUE;
      const orgDropdownText = document.querySelector('#orgDropdownText');
      if (orgDropdownText) {
        orgDropdownText.textContent = "All Ladders";
      }
    } else {
      // Player interface: Show ladder selection dropdown
      const ladders = await getAllLadders();
      if (ladders.length > 0) {
        // Default to first ladder but allow selection
        const firstLadder = ladders[0];
        currentOrg = firstLadder.slug;
        const orgDropdownText = document.querySelector('#orgDropdownText');
        if (orgDropdownText) {
          orgDropdownText.textContent = firstLadder.name;
        }
      } else {
        // No ladders available
        currentOrg = ALL_LADDERS_VALUE;
        const orgDropdownText = document.querySelector('#orgDropdownText');
        if (orgDropdownText) {
          orgDropdownText.textContent = "No Ladders Available";
        }
      }
    }
    
    await fetchState();
    await renderAll();
    wire();
    
    // unify toggles (HTML scripts removed)
    makeToggle('leaderboard-toggle','leaderboard-section', false);
    makeToggle('challenge-toggle','challenge-section', false);
    makeToggle('pendingChallenges-toggle','pendingChallenges-section', false);
    makeToggle('matchHistory-toggle','matchHistory-section', false);
    makeToggle('ladderManagement-toggle','ladderManagement-section', false);
    makeToggle('playerManagement-toggle','playerManagement-section', false);
  }

  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ if (!window.EBL_BLOCK_INIT) init(); }); else init();

})();

document.addEventListener('DOMContentLoaded', function(){
  function go(html, slug){ location.href = (location.protocol==='file:' ? html : '/'+slug+'/'); }
  var r1=document.getElementById('openRules');   if(r1) r1.onclick = ()=>go('rules.html','rules');
  var r2=document.getElementById('mobileRules'); if(r2) r2.onclick = ()=>go('rules.html','rules');
});

