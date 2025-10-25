/* 8-Ball Challenge Ladder — Complete Main Application Module */
(function(){
  'use strict';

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

  // Global state variables
  let currentOrg = ALL_LADDERS_VALUE;
  let players = {};
  let ladders = [];
  let challenges = [];
  let matches = [];

  // Set up organization/ladder selection
  async function setupOrgSelection() {
    const isAdminInterface = document.querySelector('#orgDropdownToggle') !== null || window.userRole === 'guest' || window.userRole === 'player';
    const urlParams = new URLSearchParams(window.location.search);
    const ladderParam = urlParams.get('ladder');
    
    if (ladderParam) {
      currentOrg = ladderParam;
      const orgDropdownText = document.querySelector('#orgDropdownText');
      if (orgDropdownText) {
        orgDropdownText.textContent = ladderParam;
      }
    } else if (isAdminInterface) {
      // Check if this is a guest user or regular player
      if (window.userRole === 'guest') {
        currentOrg = 'pool-players-demo';
        // No dropdown for guest users, so no need to update text
      } else if (window.userRole === 'player') {
        // Set regular players to their assigned ladder
        currentOrg = window.userLadderSlug || 'default-ladder';
        // No dropdown for regular players, so no need to update text
      } else {
        currentOrg = ALL_LADDERS_VALUE;
        const orgDropdownText = document.querySelector('#orgDropdownText');
        if (orgDropdownText) {
          orgDropdownText.textContent = "All Ladders";
        }
      }
    } else {
      if (window.API && window.API.getAllLadders) {
        const ladders = await window.API.getAllLadders();
        if (ladders.length > 0) {
          const firstLadder = ladders[0];
          currentOrg = firstLadder.slug;
          const orgDropdownText = document.querySelector('#orgDropdownText');
          if (orgDropdownText) {
            orgDropdownText.textContent = firstLadder.name;
          }
        } else {
          currentOrg = ALL_LADDERS_VALUE;
          const orgDropdownText = document.querySelector('#orgDropdownText');
          if (orgDropdownText) {
            orgDropdownText.textContent = "No Ladders Available";
          }
        }
      }
    }
    
    // Make currentOrg available globally
    window.currentOrg = currentOrg;
  }

  // Fetch all application state
  async function fetchState() {
    try {
      if (window.API && window.API.getAllLadders) {
        ladders = await window.API.getAllLadders();
      }
      
      if (window.API && window.API.getAllPlayers) {
        const playersObj = await window.API.getAllPlayers();
        players = playersObj;
      }
      
      // Load challenges for the current ladder or all ladders
      if (window.currentOrg && window.currentOrg !== 'All Ladders' && window.currentOrg !== '__ALL__') {
        try {
          const ladderSlug = window.Utils ? window.Utils.toSlug(window.currentOrg) : window.currentOrg.toLowerCase().replace(/\s+/g, '-');
          const challengesResp = await window.API.apiGet(`endpoints/challenges-new.php?ladder=${ladderSlug}`);
          challenges = challengesResp.challenges || [];
          
          // Separate pending and completed challenges
          window.pending = challenges.filter(c => c.status === 'pending' || c.status === 'scheduled');
          window.completed = challenges.filter(c => c.status === 'completed');
          
          // Also load completed matches from matches API
          try {
            const matchesResp = await window.API.apiGet(`endpoints/matches.php?ladder=${ladderSlug}`);
            const matches = matchesResp.matches || [];
            
            // Convert matches to completed challenges format for compatibility
            window.completed = matches.map(match => ({
              id: match.id, // Use match ID instead of challenge ID
              challenger_id: match.challenger_id,
              defender_id: match.defender_id,
              challengerName: match.challenger_name,
              defenderName: match.defender_name,
              winner: match.winner_id === match.challenger_id ? 'C' : 'D',
              winnerName: match.winner_name,
              challenger_score: match.challenger_score,
              defender_score: match.defender_score,
              completed_at: match.completed_at,
              recorded_at: match.created_at,
              isForfeit: match.is_forfeit || false,
              org: window.currentOrg,
              _org: window.currentOrg
            }));
            
            console.log('Loaded', matches.length, 'completed matches for ladder:', window.currentOrg);
          } catch (error) {
            console.error('Error loading matches:', error);
          }
          
          console.log('Loaded', challenges.length, 'challenges for ladder:', window.currentOrg);
          console.log('Pending challenges:', window.pending.length);
          console.log('Completed challenges:', window.completed.length);
          console.log('Sample challenge data:', challenges[0]);
        } catch (error) {
          console.error('Error loading challenges:', error);
          challenges = [];
          window.pending = [];
          window.completed = [];
        }
      } else if (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') {
        // Load all challenges from all ladders
        try {
          const challengesResp = await window.API.apiGet('endpoints/challenges-new.php?ladder=all');
          challenges = challengesResp.challenges || [];
          
          // Separate pending and completed challenges
          window.pending = challenges.filter(c => c.status === 'pending' || c.status === 'scheduled');
          window.completed = challenges.filter(c => c.status === 'completed');
          
          // Also load completed matches from matches API for all ladders
          try {
            const matchesResp = await window.API.apiGet('endpoints/matches.php?ladder=all');
            const matches = matchesResp.matches || [];
            
            // Convert matches to completed challenges format for compatibility
            window.completed = matches.map(match => ({
              id: match.id, // Use match ID instead of challenge ID
              challenger_id: match.challenger_id,
              defender_id: match.defender_id,
              challengerName: match.challenger_name,
              defenderName: match.defender_name,
              winner: match.winner_id === match.challenger_id ? 'C' : 'D',
              winnerName: match.winner_name,
              challenger_score: match.challenger_score,
              defender_score: match.defender_score,
              completed_at: match.completed_at,
              recorded_at: match.created_at,
              isForfeit: match.is_forfeit || false,
              org: match.ladder_name || match._org,
              _org: match.ladder_name || match._org
            }));
            
            console.log('Loaded', matches.length, 'completed matches for all ladders');
          } catch (error) {
            console.error('Error loading matches for all ladders:', error);
          }
          
          console.log('Loaded', challenges.length, 'challenges for all ladders');
          console.log('Pending challenges:', window.pending.length);
          console.log('Completed challenges:', window.completed.length);
          console.log('Sample challenge data:', challenges[0]);
        } catch (error) {
          console.error('Error loading challenges for all ladders:', error);
          challenges = [];
          window.pending = [];
          window.completed = [];
        }
      } else {
        // Clear challenges when no ladder is selected
        challenges = [];
        window.pending = [];
        window.completed = [];
      }
    } catch (error) {
      console.error('Error fetching application state:', error);
    }
  }

  // Render all components
  async function renderAll(){
    try {
      if (window.UI) {
        await window.UI.renderLadderManagement();
        await window.UI.renderPlayerManagement(1);
        await window.UI.renderBoard();
        await window.UI.renderSelects();
        await window.UI.renderPending(1);
        await window.UI.renderCompleted(1);
        await window.UI.renderMobileCards();
      }
    } catch (error) {
      console.error('Error rendering components:', error);
    }
  }

  // Populate organization select dropdown
  async function populateOrgSelect() {
    const menu = document.querySelector('#orgDropdownMenu');
    if (!menu) {
      console.error('orgDropdownMenu not found');
      return;
    }

    let names = [];
    try {
      if (window.API && window.API.getAllLadders) {
        const resp = await window.API.getAllLadders();
        names = (resp || []).map(l => l.name);
      }
    } catch (e) {
      console.error('Error loading ladders for dropdown:', e);
      names = [];
    }

    const items = [];
    // Always add "All Ladders" option for admin interface
    items.push(`<button class="dropdown-item" data-org-value="__ALL__">All Ladders</button>`);
    
    if (names.length) {
      items.push(...names.map(n => `<button class="dropdown-item" data-org-value="${window.Utils ? window.Utils.escapeHtml(n) : n}">${window.Utils ? window.Utils.escapeHtml(n) : n}</button>`));
    } else {
      items.push('<span class="dropdown-item disabled">— No ladders found —</span>');
    }
    
    menu.innerHTML = items.join('');
  }

  // Wire up event listeners
  function wire(){
    console.log('Setting up button event listeners...');
    
    try {
    
    // Modal controls
    const ladderModalClose = document.getElementById('ladderModalClose');
    const ladderModalCancel = document.getElementById('ladderModalCancel');
    const ladderModalSave = document.getElementById('ladderModalSave');
    
    if (ladderModalClose) {
      ladderModalClose.addEventListener('click', () => {
        if (window.UI && window.UI.closeLadderModal) {
          window.UI.closeLadderModal();
        }
      });
    }
    if (ladderModalCancel) {
      ladderModalCancel.addEventListener('click', () => {
        if (window.UI && window.UI.closeLadderModal) {
          window.UI.closeLadderModal();
        }
      });
    }
    if (ladderModalSave) {
      ladderModalSave.addEventListener('click', () => {
        if (window.UI && window.UI.saveLadder) {
          window.UI.saveLadder();
        }
      });
    }
    
    const playerModalClose = document.getElementById('playerModalClose');
    const playerModalCancel = document.getElementById('playerModalCancel');
    const playerModalSave = document.getElementById('playerModalSave');
    
    if (playerModalClose) {
      playerModalClose.addEventListener('click', () => {
        if (window.UI && window.UI.closePlayerModal) {
          window.UI.closePlayerModal();
        }
      });
    }
    if (playerModalCancel) {
      playerModalCancel.addEventListener('click', () => {
        if (window.UI && window.UI.closePlayerModal) {
          window.UI.closePlayerModal();
        }
      });
    }
    if (playerModalSave) {
      playerModalSave.addEventListener('click', () => {
        if (window.UI && window.UI.savePlayer) {
          window.UI.savePlayer();
        }
      });
    }
    
    // Role toggle event handlers (for guests and regular players)
    const toggleChallenger = document.getElementById('toggle-challenger');
    const toggleDefender = document.getElementById('toggle-defender');
    
    if (toggleChallenger && toggleDefender) {
      toggleChallenger.addEventListener('click', function() {
        // Switch to Challenger mode
        if (window.userRole === 'guest' && window.UI && window.UI.switchGuestMode) {
          window.UI.switchGuestMode('challenger');
        } else if (window.userRole === 'player' && window.UI && window.UI.switchPlayerMode) {
          window.UI.switchPlayerMode('challenger');
        }
      });
      
      toggleDefender.addEventListener('click', function() {
        // Switch to Defender mode
        if (window.userRole === 'guest' && window.UI && window.UI.switchGuestMode) {
          window.UI.switchGuestMode('defender');
        } else if (window.userRole === 'player' && window.UI && window.UI.switchPlayerMode) {
          window.UI.switchPlayerMode('defender');
        }
      });
    }
    
    // Add buttons
    const addLadderBtn = document.getElementById('addLadderBtn');
    if (addLadderBtn) {
      console.log('Setting up addLadderBtn, element:', addLadderBtn);
      console.log('Button disabled?', addLadderBtn.disabled);
      console.log('Button style display:', addLadderBtn.style.display);
      
      addLadderBtn.addEventListener('click', (e) => {
        console.log('addLadderBtn clicked!', e);
        e.preventDefault();
        e.stopPropagation();
        if (window.UI && window.UI.showLadderModal) {
          window.UI.showLadderModal();
        } else {
          console.log('UI.showLadderModal not available');
        }
      });
    } else {
      console.log('addLadderBtn not found');
    }
    
    const addPlayerBtn = document.getElementById('addPlayerBtn');
    if (addPlayerBtn) {
      console.log('Setting up addPlayerBtn');
      addPlayerBtn.addEventListener('click', () => {
        console.log('addPlayerBtn clicked');
        if (window.UI && window.UI.showPlayerModal) {
          window.UI.showPlayerModal();
        }
      });
    } else {
      console.log('addPlayerBtn not found');
    }
    
    // Click outside to close modals
    const modals = document.querySelectorAll('.modal-overlay');
    modals.forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.style.display = 'none';
        }
      });
    });

    // Ladder management table event delegation
    const laddersBody = document.querySelector('#laddersBody');
    if (laddersBody) {
      laddersBody.addEventListener('click', async (e) => {
        const button = e.target.closest('button[data-action]');
        if (!button) return;
        
        const action = button.dataset.action;
        const ladderId = button.dataset.ladderId;
        
        if (action === 'edit' && window.UI && window.UI.showLadderModal) {
          await window.UI.showLadderModal(ladderId);
        } else if (action === 'delete' && window.UI && window.UI.deleteLadderConfirm) {
          await window.UI.deleteLadderConfirm(ladderId);
        }
      });
    }

    // Player management table event delegation (prevent duplicate listeners)
    const playersBody = document.querySelector('#playersBody');
    if (playersBody && !playersBody.hasAttribute('data-wired')) {
      playersBody.setAttribute('data-wired', 'true');
      playersBody.addEventListener('click', async (e) => {
        const button = e.target.closest('button[data-action]');
        if (!button) return;
        
        const action = button.dataset.action;
        const playerId = button.dataset.playerId;
        
        if (action === 'edit' && window.UI && window.UI.showPlayerModal) {
          await window.UI.showPlayerModal(playerId);
        } else if (action === 'delete' && window.UI && window.UI.deletePlayerConfirm) {
          await window.UI.deletePlayerConfirm(playerId);
        }
      });
    }

    // Completed matches table event delegation (prevent duplicate listeners)
    const completedBody = document.querySelector('#completedBody');
    if (completedBody && !completedBody.hasAttribute('data-wired')) {
      completedBody.setAttribute('data-wired', 'true');
      completedBody.addEventListener('click', async (e) => {
        const button = e.target.closest('button[data-act]');
        if (!button) return;
        
        const action = button.dataset.act;
        const matchId = button.dataset.id;
        const org = button.dataset.org;
        
        if (action === 'cancel' && window.UI && window.UI.cancelMatchConfirm) {
          await window.UI.cancelMatchConfirm(matchId, org);
        }
      });
    }

    // Organization dropdown
    const orgDropdownToggle = document.getElementById('orgDropdownToggle');
    const orgDropdownMenu = document.getElementById('orgDropdownMenu');
    const orgDropdownText = document.getElementById('orgDropdownText');
    
    // Add click handler for dropdown toggle
    if (orgDropdownToggle && orgDropdownMenu) {
      orgDropdownToggle.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        orgDropdownMenu.classList.add('open');
      });
    }
    
    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#orgDropdownToggle') && !e.target.closest('#orgDropdownMenu')) {
        orgDropdownMenu?.classList.remove('open');
      }
      
      // Close header dropdowns when clicking outside
      if (!e.target.closest('.header-actions .dropdown')) {
        document.querySelectorAll('.header-actions .dropdown').forEach(dropdown => {
          dropdown.classList.remove('open');
        });
      }
    });
    
    // Handle dropdown item clicks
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
          orgDropdownMenu.classList.remove('open');
          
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

    // Logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      console.log('Setting up logoutBtn');
      logoutBtn.addEventListener('click', async () => {
        console.log('logoutBtn clicked');
        try {
          const response = await fetch('api/auth/logout.php', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            credentials: 'include'
          });
          
          if (response.ok) {
            // Redirect to login page after successful logout
            window.location.href = 'login.php';
          } else {
            console.error('Logout failed');
            // Still redirect to login page even if logout API fails
            window.location.href = 'login.php';
          }
        } catch (error) {
          console.error('Logout error:', error);
          // Still redirect to login page even if logout API fails
          window.location.href = 'login.php';
        }
      });
    } else {
      console.log('logoutBtn not found');
    }

    // Rules button
    const openRules = document.getElementById('openRules');
    if (openRules) {
      console.log('Setting up openRules');
      openRules.addEventListener('click', () => {
        console.log('openRules clicked');
        // Open rules functionality
        window.open('rules.html', '_blank');
      });
    } else {
      console.log('openRules not found');
    }

    // Help button
    const openHelp = document.getElementById('openHelp');
    if (openHelp) {
      console.log('Setting up openHelp');
      openHelp.addEventListener('click', () => {
        console.log('openHelp clicked');
        // Open help functionality - could link to documentation or show help modal
        alert('Help feature coming soon! This will link to documentation and FAQ.');
      });
    } else {
      console.log('openHelp not found');
    }

    // Profile button
    const openProfile = document.getElementById('openProfile');
    if (openProfile) {
      console.log('Setting up openProfile');
      openProfile.addEventListener('click', () => {
        console.log('openProfile clicked');
        // Open profile functionality - could show user info, change password, etc.
        alert('Profile feature coming soon! This will allow you to update your profile and change password.');
      });
    } else {
      console.log('openProfile not found');
    }

    // Hamburger menu for mobile
    const hamburgerToggle = document.getElementById('hamburgerToggle');
    const mobileMenu = document.getElementById('mobileMenu');
    
    if (hamburgerToggle && mobileMenu) {
      console.log('Setting up hamburgerToggle');
      hamburgerToggle.addEventListener('click', () => {
        console.log('hamburgerToggle clicked');
        mobileMenu.classList.toggle('open');
      });
    } else {
      console.log('hamburgerToggle or mobileMenu not found');
    }

    // Mobile menu items
    const mobileRules = document.getElementById('mobileRules');
    const mobileHelp = document.getElementById('mobileHelp');
    const mobileProfile = document.getElementById('mobileProfile');

    if (mobileRules) {
      console.log('Setting up mobileRules');
      mobileRules.addEventListener('click', () => {
        console.log('mobileRules clicked');
        window.open('rules.html', '_blank');
      });
    }

    if (mobileHelp) {
      console.log('Setting up mobileHelp');
      mobileHelp.addEventListener('click', () => {
        console.log('mobileHelp clicked');
        // Open help functionality - could link to documentation or show help modal
        alert('Help feature coming soon! This will link to documentation and FAQ.');
      });
    }

    if (mobileProfile) {
      console.log('Setting up mobileProfile');
      mobileProfile.addEventListener('click', () => {
        console.log('mobileProfile clicked');
        // Open profile functionality - could show user info, change password, etc.
        alert('Profile feature coming soon! This will allow you to update your profile and change password.');
      });
    }






    // Create Challenge button
    const createChallengeBtn = document.getElementById('createChallengeBtn');
    if (createChallengeBtn) {
      console.log('Setting up createChallengeBtn');
      createChallengeBtn.addEventListener('click', async () => {
        console.log('createChallengeBtn clicked');
        // Must be on a single org (not All Orgs)
        if (!currentOrg || currentOrg === ALL_LADDERS_VALUE) {
          if (window.Validation && window.Validation.showUserMessage) {
            window.Validation.showUserMessage('Select a ladder first from the dropdown.', 'error');
          }
          return;
        }
        
        const chalSel = document.querySelector('#challengerSel');
        const defSel = document.querySelector('#defenderSel');
        
        if (!chalSel || !defSel) {
          console.error('Challenge select elements not found');
          return;
        }
        
        const challengerRid = chalSel.value;
        const defenderRid = defSel.value;
        
        try {
          // Validate challenge data
          if (!challengerRid || !defenderRid) {
            if (window.Validation && window.Validation.showUserMessage) {
              window.Validation.showUserMessage('Please select both challenger and defender', 'error');
            }
            return;
          }

          if (challengerRid === defenderRid) {
            if (window.Validation && window.Validation.showUserMessage) {
              window.Validation.showUserMessage('Challenger and defender must be different players', 'error');
            }
            return;
          }
          
          // Create challenge via API
          console.log('Creating challenge:', { challengerRid, defenderRid, currentOrg });
          
          const ladderSlug = window.Utils ? window.Utils.toSlug(currentOrg) : currentOrg.toLowerCase().replace(/\s+/g, '-');
          const response = await window.API.apiPost('endpoints/challenges-new.php', {
            op: 'create',
            ladder: ladderSlug,
            challenger_id: parseInt(challengerRid),
            defender_id: parseInt(defenderRid),
            seed: false // For now, always false
          });

          if (response && (response.ok || response.success)) {
            if (window.Validation && window.Validation.showUserMessage) {
              window.Validation.showUserMessage('Challenge created successfully!', 'success');
            }
            
            // Reset form and refresh UI
            if (window.BilliardBoard && window.BilliardBoard.fetchState) {
              await window.BilliardBoard.fetchState();
            }
            
            // Re-render challenge selects to reset dropdowns properly
            if (window.UI && window.UI.renderSelects) {
              await window.UI.renderSelects();
            }
            if (window.BilliardBoard && window.BilliardBoard.renderAll) {
              await window.BilliardBoard.renderAll();
            }
            
        // Also refresh the challenge selects to update available players
        if (window.UI && window.UI.renderSelects) {
          await window.UI.renderSelects();
        }
      } else {
        if (window.Validation && window.Validation.showUserMessage) {
          window.Validation.showUserMessage(response?.message || 'Error creating challenge', 'error');
        }
      }
      
    } catch (error) {
      console.error('Error creating challenge:', error);
      if (window.Validation && window.Validation.showUserMessage) {
        window.Validation.showUserMessage('Error creating challenge: ' + error.message, 'error');
      }
    }
  });
}

    // Set up pending challenges event delegation
    const pendingBody = document.querySelector('#pendingBody');
    if (pendingBody) {
      console.log('Setting up pending challenges event delegation');
      pendingBody.addEventListener('click', async (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        
        const act = btn.dataset.act;
        const id = btn.dataset.id;
        
        console.log('Pending challenge button clicked:', act, id);
        
        try {
          if (act === 'cancel') {
            console.log('CANCEL: Starting cancel operation...');
            const org = btn.dataset.org || window.currentOrg;
            
            const requestData = {
              op: 'update',
              id: id,
              status: 'cancelled'
            };
            
            console.log('Sending cancel request:', requestData);
            
            const response = await window.API.apiPost('endpoints/challenges-new.php', requestData);
            
            if (response && (response.ok || response.success)) {
              if (window.Validation && window.Validation.showUserMessage) {
                window.Validation.showUserMessage('Challenge cancelled successfully', 'success');
              }
              
              // Refresh the UI
              if (window.BilliardBoard && window.BilliardBoard.fetchState) {
                await window.BilliardBoard.fetchState();
              }
              if (window.BilliardBoard && window.BilliardBoard.renderAll) {
                await window.BilliardBoard.renderAll();
              }
            } else {
              if (window.Validation && window.Validation.showUserMessage) {
                window.Validation.showUserMessage(response?.message || 'Error cancelling challenge', 'error');
              }
            }
          } else if (act === 'record') {
            const row = btn.closest('tr');
            const org = btn.dataset.org || window.currentOrg;
            const challengerRid = btn.dataset.chal;
            const defenderRid = btn.dataset.def;

            // Use the per-row numeric inputs (treated as points/games for this match)
            const chInput = row.querySelector('input[data-role="chScore"]');
            const dfInput = row.querySelector('input[data-role="dfScore"]');
            const completedDateInput = row.querySelector('input[data-role="completedDate"]');

            if (!chInput || !dfInput) {
              if (window.Validation && window.Validation.showUserMessage) {
                window.Validation.showUserMessage('Score inputs not found', 'error');
              }
              return;
            }
            
            // Validate completed date is required
            if (!completedDateInput || !completedDateInput.value || completedDateInput.value.trim() === '') {
              if (window.Validation && window.Validation.showUserMessage) {
                window.Validation.showUserMessage('Completion date is required', 'error');
              }
              return;
            }

        const chVal = parseInt(chInput.value) || 0;
        const dfVal = parseInt(dfInput.value) || 0;
        const totalScore = chVal + dfVal;

        if (chVal === dfVal) {
          if (window.Validation && window.Validation.showUserMessage) {
            window.Validation.showUserMessage('Scores cannot be tied', 'error');
          }
          return;
        }

        if (totalScore < 5) {
          if (window.Validation && window.Validation.showUserMessage) {
            window.Validation.showUserMessage('Total score must be 5 or greater to record match', 'error');
          }
          return;
        }

            const winnerId = (chVal > dfVal) ? challengerRid : defenderRid;

            try {
              const result = await window.API.apiPost('endpoints/matches.php', {
                op: 'create',
                challenge_id: id,
                winner_id: winnerId,
                challenger_score: chVal,
                defender_score: dfVal,
                completed_at: completedDateInput.value
              });

              if (result && (result.ok || result.success)) {
                if (window.Validation && window.Validation.showUserMessage) {
                  window.Validation.showUserMessage('Match recorded successfully!', 'success');
                }
                
                // Clear UI state to force fresh data
                window.pending = [];
                window.completed = [];
                window.players = [];
                
                // Longer delay to ensure database transaction is fully committed
                await new Promise(resolve => setTimeout(resolve, 500));
                
                // Refresh the UI
                if (window.BilliardBoard && window.BilliardBoard.fetchState) {
                  await window.BilliardBoard.fetchState();
                }
                if (window.BilliardBoard && window.BilliardBoard.renderAll) {
                  await window.BilliardBoard.renderAll();
                }
                
                // Re-render challenge selects to reset dropdowns properly
                if (window.UI && window.UI.renderSelects) {
                  await window.UI.renderSelects();
                }
              } else {
                if (window.Validation && window.Validation.showUserMessage) {
                  window.Validation.showUserMessage(result?.message || 'Error recording match', 'error');
                }
              }
            } catch (error) {
              console.error('Error recording match:', error);
              if (window.Validation && window.Validation.showUserMessage) {
                window.Validation.showUserMessage('Error recording match: ' + error.message, 'error');
              }
            }
          } else if (act === 'forfeit') {
            const org = btn.dataset.org || window.currentOrg;
            const challengeId = id;
            
            console.log('Challenge ID:', challengeId);
            console.log('Organization:', org);
            
            // Ask who forfeited
            const forfeiter = prompt('Who forfeited? Enter "C" for Challenger or "D" for Defender');
            if (!forfeiter) {
              console.log('Forfeit cancelled by user');
              return;
            }
            
            const forfeiterCode = String(forfeiter).trim().toUpperCase();
            if (forfeiterCode !== 'C' && forfeiterCode !== 'D') {
              if (window.Validation && window.Validation.showUserMessage) {
                window.Validation.showUserMessage('Please enter "C" for Challenger or "D" for Defender', 'error');
              }
              return;
            }
            
            console.log('Forfeiter:', forfeiterCode);
            
            // Get challenge details from existing data
            try {
              // Get challenge details from the current state
              console.log('Available window variables:', Object.keys(window).filter(k => k.includes('pending') || k.includes('challenge')));
              console.log('window.pending:', window.pending);
              console.log('window.challenges:', window.challenges);
              console.log('window.ui:', window.ui);
              
              // Try different possible variable names
              let currentChallenges = window.pending || window.challenges || window.ui?.pending || [];
              let challenge = currentChallenges.find(c => c.id == challengeId);
              
              // If not found, try to get from the UI data
              if (!challenge && window.ui) {
                currentChallenges = window.ui.pending || window.ui.challenges || [];
                challenge = currentChallenges.find(c => c.id == challengeId);
              }
              
              console.log('Current challenges:', currentChallenges);
              console.log('Looking for challenge ID:', challengeId);
              console.log('Found challenge:', challenge);
              
              // If still not found, create a simple challenge object from the button data
              if (!challenge) {
                console.log('Challenge not found in data, creating from button attributes...');
                const chalId = btn.dataset.chal;
                const defId = btn.dataset.def;
                
                if (chalId && defId) {
                  challenge = {
                    id: challengeId,
                    challengerRid: parseInt(chalId),
                    defenderRid: parseInt(defId)
                  };
                  console.log('Created challenge from button data:', challenge);
                } else {
                  throw new Error('Could not find challenge in current data and no button data available');
                }
              }
              
              const forfeitingPlayerId = (forfeiterCode === 'C') ? challenge.challengerRid : challenge.defenderRid;
              
              console.log('Challenge details - Challenger ID:', challenge.challengerRid, 'Defender ID:', challenge.defenderRid);
              console.log('Forfeiting player ID:', forfeitingPlayerId);
              
              // Apply forfeit penalty
              const forfeitResponse = await window.API.apiPost('endpoints/matches.php', {
                op: 'forfeit',
                challenge_id: challengeId,
                forfeiting_player_id: forfeitingPlayerId
              });
              
              if (forfeitResponse && (forfeitResponse.ok || forfeitResponse.success)) {
                console.log('Forfeit penalty applied successfully');
                
                if (window.Validation && window.Validation.showUserMessage) {
                  window.Validation.showUserMessage('Forfeit penalty applied (-1 point)', 'success');
                }
                
                // Refresh the UI
                if (window.BilliardBoard && window.BilliardBoard.fetchState) {
                  await window.BilliardBoard.fetchState();
                }
                if (window.BilliardBoard && window.BilliardBoard.renderAll) {
                  await window.BilliardBoard.renderAll();
                }
                
              } else {
                console.log('Error response:', forfeitResponse);
                
                if (window.Validation && window.Validation.showUserMessage) {
                  window.Validation.showUserMessage(forfeitResponse?.message || 'Error applying forfeit penalty', 'error');
                }
              }
              
            } catch (error) {
              console.error('Forfeit error:', error);
              if (window.Validation && window.Validation.showUserMessage) {
                window.Validation.showUserMessage('Error processing forfeit: ' + error.message, 'error');
              }
            }
          }
        } catch (error) {
          console.error('Error handling pending challenge action:', error);
          if (window.Validation && window.Validation.showUserMessage) {
            window.Validation.showUserMessage('Error: ' + error.message, 'error');
          }
        }
      });
    } else {
      console.log('pendingBody element not found for event delegation');
    }

    // Toggle sections
    const toggles = document.querySelectorAll('[id$="-toggle"]');
    toggles.forEach(toggle => {
      toggle.addEventListener('click', () => {
        const sectionId = toggle.id.replace('-toggle', '-section');
        const section = document.getElementById(sectionId);
        if (section) {
          section.style.display = section.style.display === 'none' ? 'block' : 'none';
          
          // Rotate arrow
          const arrow = toggle.querySelector('.dropdown-arrow');
          if (arrow) {
            arrow.style.transform = section.style.display === 'none' ? 'rotate(0deg)' : 'rotate(180deg)';
          }
        }
      });
    });
    
    } catch (error) {
      console.error('Error setting up event listeners:', error);
    }
  }

  // Initialize the application
  async function init(){
    try {
      console.log('Initializing BilliardBoard application... [UPDATED: ' + new Date().toISOString() + ']');
      
      // Run migration if needed
      if (window.Utils && window.Utils.migratePlayers) {
        window.Utils.migratePlayers();
      }
      
      // Initialize ladder management system
      if (window.API && window.API.updateActiveLaddersArray) {
        await window.API.updateActiveLaddersArray();
      }
      
      // Initialize player management system with timeout protection
      console.log('Initializing player management system...');
      if (window.API && window.API.getAllActivePlayers) {
        window.rosterAll = await Promise.race([
          window.API.getAllActivePlayers(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 10000))
        ]);

        if (window.rosterAll?.length > 0) {
          console.log(`Loaded ${window.rosterAll.length} players`);
        } else {
          console.log('No players loaded, continuing with empty roster');
          window.rosterAll = [];
        }
      }

      // Set up organization/ladder selection
      await setupOrgSelection();
      
  // Populate organization select
  await populateOrgSelect();
      
      // Fetch initial data
      await fetchState();
      
      // Render all components
      await renderAll();
      
      // Wire up event listeners
      wire();
      
      console.log('Application initialized successfully');
      
      // Mark initialization as complete
      window.EBL_BLOCK_INIT = true;
      
    } catch (error) {
      console.error('Error during initialization:', error);
      
      // Continue with empty roster instead of freezing
      window.rosterAll = [];
      console.log('Continuing with empty roster due to initialization error');
      
      // Mark initialization as complete even with errors
      window.EBL_BLOCK_INIT = true;
    }
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    // Use setTimeout to ensure DOM is fully ready
    setTimeout(init, 100);
  }

  // Export main functions to global scope
  window.BilliardBoard = {
    init,
    renderAll,
    fetchState,
    wire,
    setupOrgSelection,
    populateOrgSelect
  };

  // Make state variables available globally
  window.currentOrg = currentOrg;
  window.players = players;
  window.ladders = ladders;
  window.challenges = challenges;
  window.matches = matches;

})();
