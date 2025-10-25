/* 8-Ball Challenge Ladder — Complete UI Module */
(function(){
  'use strict';

  // ---- Email Masking Function ----
  function maskEmail(email) {
    if (!email || !email.includes('@')) return email || '';
    const [local, domain] = email.split('@');
    if (local.length <= 1) return email;
    return local.charAt(0) + '***@' + domain;
  }

  // ---- UI Rendering Functions ----
  async function renderLadderManagement() {
    const tbody = document.querySelector('#laddersBody');
    const table = document.querySelector('#ladderManagementTable table');
    if (!tbody || !table) return;
    tbody.innerHTML = '';
    
    // Add/remove CSS class based on whether specific ladder is selected
    const isSpecificLadder = window.currentOrg && window.currentOrg !== '__ALL__' && window.currentOrg !== '__ALL__';
    if (isSpecificLadder) {
      table.classList.add('specific-ladder-selected');
    } else {
      table.classList.remove('specific-ladder-selected');
    }

    try {
      let rows = [];
      
      if (!window.currentOrg || window.currentOrg === '__ALL__' || window.currentOrg === '__ALL__') {
        // Show all ladders
        if (window.API && window.API.getAllLadders) {
          const r = await window.API.getAllLadders();
          rows = r || [];
        }
      } else {
        // Show only the selected ladder
        if (window.API && window.API.getAllLadders) {
          const r = await window.API.getAllLadders();
          const allLadders = r || [];
          // Compare by slug (window.currentOrg) instead of name
          rows = allLadders.filter(l => l.slug === window.currentOrg || l.name === window.currentOrg);
        }
      }
      
      if (!rows.length) {
        const tr = document.createElement('tr');
        const message = (!window.currentOrg || window.currentOrg === '__ALL__' || window.currentOrg === '__ALL__') 
          ? 'No ladders.' 
          : `No ladder found matching "${window.currentOrg}".`;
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
        
        // Debug logging
        if (l.email && l.email.includes('@')) {
          console.log('Email masking debug:', {
            currentOrg: window.currentOrg,
            userRole: window.userRole,
            ladderName: l.name,
            ladderSlug: l.slug,
            isWelcomeZone: isWelcomeZone,
            shouldMaskEmail: shouldMaskEmail,
            originalEmail: l.email,
            displayEmail: displayEmail
          });
        }
        
        tr.innerHTML = `
          <td>${window.Utils.escapeHtml(l.contact || '')}</td>
          <td class="ladder-name-data">${window.Utils.escapeHtml(l.name)}</td>
          <td>${window.Utils.escapeHtml(displayEmail)}</td>
          <td>${window.Utils.escapeHtml(l.phone || '')}</td>
          <td>${window.Utils.escapeHtml(l.description || '')}</td>
          <td><span style="color:var(--success)">${window.Utils.escapeHtml(l.status || 'active')}</span></td>
          <td>
            ${window.userRole !== 'guest' ? `
              <button class="button action" data-action="edit" data-ladder-id="${l.id}">Edit</button>
              <button class="button action" data-action="delete" data-ladder-id="${l.id}">Delete</button>
            ` : '<span style="color: #9ca3af; font-style: italic;">View Only</span>'}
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
        if (window.API && window.API.getAllLadders) {
          const ladders = await window.API.getAllLadders();
          const ladder = ladders.find(l => l.id == ladderId);
          
          if (!ladder) {
            console.error('Ladder not found:', ladderId);
            if (window.Validation && window.Validation.showUserMessage) {
              window.Validation.showUserMessage('Ladder not found. Please refresh and try again.', 'error');
            }
            return;
          }
          
          modalTitle.textContent = 'Edit Ladder';
          form.querySelector('#ladderName').value = ladder.name || '';
          form.querySelector('#ladderDescription').value = ladder.description || '';
          form.querySelector('#ladderContact').value = ladder.contact || '';
          form.querySelector('#ladderPhone').value = ladder.phone || '';
          form.querySelector('#ladderEmail').value = ladder.email || '';
          form.querySelector('#ladderStatus').value = ladder.status || 'active';
        }
      } catch (error) {
        console.error('Error loading ladder data:', error);
        if (window.Validation && window.Validation.showUserMessage) {
          window.Validation.showUserMessage('Error loading ladder data. Please try again.', 'error');
        }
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
    const slug = window.Utils ? window.Utils.toSlug(name) : name;

    // Clear any existing validation errors
    if (window.Validation) {
      window.Validation.clearValidationError('ladderEmail');
      window.Validation.clearValidationError('ladderPhone');
    }

    // Validate required fields
    if (!email || email.trim() === '') {
      if (window.Validation) {
        window.Validation.showValidationError('ladderEmail', 'Email address is required');
      }
      return;
    }

    if (!phone || phone.trim() === '') {
      if (window.Validation) {
        window.Validation.showValidationError('ladderPhone', 'Phone number is required');
      }
      return;
    }

    // Validate email format
    if (window.Validation && !window.Validation.validateEmail(email)) {
      window.Validation.showValidationError('ladderEmail', 'Please enter a valid email address (e.g., user@domain.com)');
      return;
    }

    // Validate phone format
    if (window.Validation && !window.Validation.validatePhone(phone)) {
      window.Validation.showValidationError('ladderPhone', 'Please enter a valid phone number with at least 10 digits');
      return;
    }

    const ladderData = {
      name: name,
      description: description,
      contact: contact,
      phone: phone,
      email: email,
      status: status
    };

    try {
      if (ladderId) {
        if (window.API && window.API.updateLadder) {
          await window.API.updateLadder(ladderId, ladderData);
        }
      } else {
        if (window.API && window.API.addLadder) {
          await window.API.addLadder(ladderData);
        }
      }
      
      if (typeof populateOrgSelect === 'function') await populateOrgSelect();
      if (typeof renderLadderManagement === 'function') await renderLadderManagement();
      const modal = document.querySelector('#ladderModal'); 
      if (modal) modal.style.display='none';
    } catch (e) {
      alert('Ladder save failed: ' + (e?.message || e));
    }
  }

  async function deleteLadderConfirm(ladderId) {
    try {
      // Get ladder data from database
      if (window.API && window.API.getAllLadders) {
        const ladders = await window.API.getAllLadders();
        const ladder = ladders.find(l => l.id == ladderId);
        
        if (!ladder) {
          console.error('Ladder not found for deletion:', ladderId);
          if (window.Validation && window.Validation.showUserMessage) {
            window.Validation.showUserMessage('Ladder not found. Please refresh and try again.', 'error');
          }
          return;
        }

        if (confirm(`Are you sure you want to delete the ladder "${ladder.name || 'Unknown'}"?`)) {
          try {
            if (window.API && window.API.deleteLadder) {
              await window.API.deleteLadder(ladderId);
            }
            await renderLadderManagement();
            if (typeof populateOrgSelect === 'function') populateOrgSelect(); // Refresh the dropdown
            
            if (window.Validation && window.Validation.showUserMessage) {
              window.Validation.showUserMessage('Ladder deleted successfully!', 'success');
            }
          } catch (error) {
            if (window.Validation && window.Validation.showUserMessage) {
              window.Validation.showUserMessage('Error deleting ladder: ' + error.message, 'error');
            }
          }
        }
      }
    } catch (error) {
      console.error('Error loading ladder data for deletion:', error);
      if (window.Validation && window.Validation.showUserMessage) {
        window.Validation.showUserMessage('Error loading ladder data. Please try again.', 'error');
      }
    }
  }

  // ---- Player Management Functions ----
  async function showPlayerModal(playerId = null) {
    const modal = document.querySelector('#playerModal');
    const modalTitle = document.querySelector('#playerModalTitle');
    const form = document.querySelector('#playerForm');
    
    if (playerId) {
      try {
        // Get player data from database
        if (window.API && window.API.getAllPlayers) {
          const playersObj = await window.API.getAllPlayers();
          const players = Object.values(playersObj);
          const player = players.find(p => p.id == playerId);
          
          if (!player) {
            console.error('Player not found:', playerId);
            if (window.Validation && window.Validation.showUserMessage) {
              window.Validation.showUserMessage('Player not found. Please refresh and try again.', 'error');
            }
            return;
          }
          
          modalTitle.textContent = 'Edit Player';
          form.querySelector('#playerName').value = player.name || '';
          form.querySelector('#playerEmail').value = player.email || '';
          form.querySelector('#playerPhone').value = player.phone || '';
          form.querySelector('#playerLadder').value = player.ladder_id || '';
          form.querySelector('#playerStatus').value = player.status || 'active';
          form.querySelector('#playerNotes').value = player.notes || '';
          
          form.dataset.playerId = playerId;
        }
      } catch (error) {
        console.error('Error loading player data:', error);
        if (window.Validation && window.Validation.showUserMessage) {
          window.Validation.showUserMessage('Error loading player data. Please try again.', 'error');
        }
        return;
      }
    } else {
      modalTitle.textContent = 'Add Player';
      form.reset();
      delete form.dataset.playerId;
    }
    
    // Populate ladder dropdown
    try {
      if (window.API && window.API.getAllLadders) {
        const ladders = await window.API.getAllLadders();
        const ladderSelect = form.querySelector('#playerLadder');
        ladderSelect.innerHTML = '<option value="">Select a ladder...</option>';
        
        ladders.forEach(ladder => {
          const option = document.createElement('option');
          option.value = ladder.id;
          option.textContent = ladder.name;
          ladderSelect.appendChild(option);
        });
      }
    } catch (error) {
      console.error('Error loading ladders for dropdown:', error);
    }
    
    modal.style.display = 'block';
    modal.dataset.playerId = playerId || '';
  }

  async function savePlayer() {
    const form = document.querySelector('#playerForm');
    const formData = new FormData(form);
    const playerId = form.closest('.modal-overlay').dataset.playerId;
    const name = formData.get('player_name');
    const email = formData.get('email');
    const phone = formData.get('phone');
    const ladder = formData.get('ladder');
    const status = formData.get('status');
    const notes = formData.get('notes');

    // Clear any existing validation errors
    if (window.Validation) {
      window.Validation.clearValidationError('playerEmail');
      window.Validation.clearValidationError('playerPhone');
    }

    // Validate required fields
    if (!name || name.trim() === '') {
      if (window.Validation) {
        window.Validation.showValidationError('playerName', 'Player name is required');
      }
      return;
    }

    if (!email || email.trim() === '') {
      if (window.Validation) {
        window.Validation.showValidationError('playerEmail', 'Email address is required');
      }
      return;
    }

    if (!phone || phone.trim() === '') {
      if (window.Validation) {
        window.Validation.showValidationError('playerPhone', 'Phone number is required');
      }
      return;
    }

    if (!ladder) {
      if (window.Validation) {
        window.Validation.showValidationError('playerLadder', 'Please select a ladder');
      }
      return;
    }

    // Validate email format
    if (window.Validation && !window.Validation.validateEmail(email)) {
      window.Validation.showValidationError('playerEmail', 'Please enter a valid email address (e.g., user@domain.com)');
      return;
    }

    // Validate phone format
    if (window.Validation && !window.Validation.validatePhone(phone)) {
      window.Validation.showValidationError('playerPhone', 'Please enter a valid phone number with at least 10 digits');
      return;
    }

    // Get ladder slug from ladder ID
    let ladderSlug = ladder;
    if (window.activeLadders && window.activeLadders.length > 0) {
      const selectedLadder = window.activeLadders.find(l => l.id == ladder);
      if (selectedLadder) {
        ladderSlug = selectedLadder.slug;
      }
    }

    const playerData = {
      name: name,  // API expects 'name', not 'player_name'
      email: email,
      phone: phone,
      ladder: ladderSlug,  // API expects ladder slug, not ID
      status: status,
      notes: notes
    };

    console.log('Saving player with data:', playerData);
    console.log('Ladder ID from form:', ladder);
    console.log('Ladder slug resolved:', ladderSlug);

    try {
      let response;
      if (playerId) {
        if (window.API && window.API.updatePlayer) {
          response = await window.API.updatePlayer(playerId, playerData);
        }
      } else {
        if (window.API && window.API.addPlayer) {
          response = await window.API.addPlayer(playerData);
        }
      }
      
      console.log('Player save response:', response);
      
      if (response && (response.ok || response.success)) {
        // Success - refresh the UI
        console.log('Player saved successfully, refreshing UI...');
        
        // Close modal first
        const modal = document.querySelector('#playerModal'); 
        if (modal) modal.style.display='none';
        
        // Refresh the player roster
        if (window.API && window.API.getAllActivePlayers) {
          window.rosterAll = await window.API.getAllActivePlayers();
          console.log('Refreshed roster with', Object.keys(window.rosterAll).length, 'players');
        }
        
        // Re-render the player management section
        if (window.UI && window.UI.renderPlayerManagement) {
          await window.UI.renderPlayerManagement(1);
          console.log('Player management re-rendered');
        } else if (typeof renderPlayerManagement === 'function') {
          await renderPlayerManagement(1);
          console.log('Player management re-rendered (fallback)');
        } else {
          console.log('renderPlayerManagement function not found');
        }
        
        // Also refresh the leaderboard
        if (window.UI && window.UI.renderBoard) {
          await window.UI.renderBoard();
          console.log('Leaderboard re-rendered');
        }
        
        // Show success message
        if (window.Validation && window.Validation.showUserMessage) {
          window.Validation.showUserMessage(playerId ? 'Player updated successfully!' : 'Player created successfully!', 'success');
        }
      } else {
        // API returned error
        console.error('Player save failed:', response);
        if (window.Validation && window.Validation.showUserMessage) {
          window.Validation.showUserMessage(response?.message || 'Error saving player', 'error');
        }
      }
    } catch (e) {
      console.error('Player save error:', e);
      if (window.Validation && window.Validation.showUserMessage) {
        window.Validation.showUserMessage('Player save failed: ' + (e?.message || e), 'error');
      }
    }
  }

  async function deletePlayerConfirm(playerId) {
    try {
      // Get player data from database
      if (window.API && window.API.getAllPlayers) {
        const playersObj = await window.API.getAllPlayers();
        const players = Object.values(playersObj);
        const player = players.find(p => p.id == playerId);
        
        if (!player) {
          console.error('Player not found for deletion:', playerId);
          if (window.Validation && window.Validation.showUserMessage) {
            window.Validation.showUserMessage('Player not found. Please refresh and try again.', 'error');
          }
          return;
        }

        if (confirm(`Are you sure you want to delete the player "${player.name || 'Unknown'}"?`)) {
          try {
            if (window.API && window.API.deletePlayer) {
              await window.API.deletePlayer(playerId);
            }
            await renderPlayerManagement(1);
            
            if (window.Validation && window.Validation.showUserMessage) {
              window.Validation.showUserMessage('Player deleted successfully!', 'success');
            }
            
            // Refresh the player roster
            if (window.API && window.API.getAllActivePlayers) {
              window.rosterAll = await window.API.getAllActivePlayers();
            }
          } catch (error) {
            if (window.Validation && window.Validation.showUserMessage) {
              window.Validation.showUserMessage('Error deleting player: ' + error.message, 'error');
            }
          }
        }
      }
    } catch (error) {
      console.error('Error loading player data for deletion:', error);
      if (window.Validation && window.Validation.showUserMessage) {
        window.Validation.showUserMessage('Error loading player data. Please try again.', 'error');
      }
    }
  }

  async function cancelMatchConfirm(matchId, org) {
    try {
      console.log('cancelMatchConfirm called with matchId:', matchId, 'org:', org);
      
      // Get match data from database to show confirmation details
      if (window.API && window.API.getAllMatches) {
        console.log('Calling getAllMatches...');
        const matches = await window.API.getAllMatches();
        console.log('getAllMatches returned:', matches);
        const match = matches.find(m => m.id == matchId);
        console.log('Found match:', match);
        
        if (!match) {
          console.error('Match not found for cancellation:', matchId);
          if (window.Validation && window.Validation.showUserMessage) {
            window.Validation.showUserMessage('Match not found. Please refresh and try again.', 'error');
          } else {
            alert('Match not found. Please refresh and try again.');
          }
          return;
        }

        const challengerName = match.challenger_name || 'Unknown';
        const defenderName = match.defender_name || 'Unknown';
        const winnerName = match.winnerName || 'Unknown';
        const score = match.challenger_score && match.defender_score ? 
          `${match.challenger_score}-${match.defender_score}` : 'N/A';

        if (confirm(`Are you sure you want to cancel this match?\n\n${challengerName} vs ${defenderName}\nWinner: ${winnerName}\nScore: ${score}\n\nThis will reverse all player statistics and remove the match from history.`)) {
          try {
            if (window.API && window.API.cancelMatch) {
              await window.API.cancelMatch(matchId);
            }
            
            // Refresh all data to show updated stats
            if (window.Main && window.Main.init) {
              await window.Main.init();
            }
            
            if (window.Validation && window.Validation.showUserMessage) {
              window.Validation.showUserMessage('Match cancelled successfully! Player statistics have been restored.', 'success');
            } else {
              alert('Match cancelled successfully! Player statistics have been restored.');
            }
          } catch (error) {
            console.error('Error cancelling match:', error);
            if (window.Validation && window.Validation.showUserMessage) {
              window.Validation.showUserMessage('Error cancelling match: ' + error.message, 'error');
            } else {
              alert('Error cancelling match: ' + error.message);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error loading match data for cancellation:', error);
      if (window.Validation && window.Validation.showUserMessage) {
        window.Validation.showUserMessage('Error loading match data. Please try again.', 'error');
      } else {
        alert('Error loading match data. Please try again.');
      }
    }
  }

  // Placeholder functions for other UI components (to be implemented)
  async function renderPlayerManagement(page = 1) {
    console.log('Rendering player management for currentOrg:', window.currentOrg, 'page:', page);
    const tbody = document.querySelector('#playersBody');
    const table = document.querySelector('#playerManagementTable table');
    if (!tbody || !table) return;
    tbody.innerHTML = '';

    // Add/remove CSS class based on whether specific ladder is selected
    const isSpecificLadder = window.currentOrg && window.currentOrg !== '__ALL__' && window.currentOrg !== 'All Ladders';
    if (isSpecificLadder) {
      table.classList.add('specific-ladder-selected');
    } else {
      table.classList.remove('specific-ladder-selected');
    }

    const sel = (window.currentOrg || document.querySelector('#orgDropdownText')?.textContent || '').trim();
    
    let rows = [];
    
    if (!window.currentOrg || window.currentOrg === '__ALL__' || window.currentOrg === 'All Ladders') {
      // Show all players from all ladders
      try {
        const r = await window.API.apiGet('endpoints/players.php?ladder=all');
        rows = r.players || [];
      } catch (error) {
        console.error('Error loading all players:', error);
        rows = [];
      }
    } else {
      // Show players from specific ladder
      const slug = window.Utils ? window.Utils.toSlug(window.currentOrg) : window.currentOrg.toLowerCase().replace(/\s+/g, '-');
      try {
        const r = await window.API.apiGet(`endpoints/players.php?ladder=${slug}`);
        rows = r.players || [];
      } catch (error) {
        console.error('Error loading players for ladder:', error);
        rows = [];
      }
    }

    if (!rows.length) {
      const tr = document.createElement('tr');
      const colspan = isSpecificLadder ? "6" : "7"; // One less column when ladder column is hidden
      tr.innerHTML = `<td colspan="${colspan}" style="text-align:center;color:var(--gray-600)">No players yet.</td>`;
      tbody.appendChild(tr);
      return;
    }

    // Apply pagination - show 6 records per page
    const pageSize = 6;
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedRows = rows.slice(startIndex, endIndex);
    const totalPages = Math.ceil(rows.length / pageSize);
    
    console.log(`Showing page ${page} of ${totalPages} (${paginatedRows.length} of ${rows.length} players)`);

    // Get ladder names for display
    let ladderNames = {};
    if (sel === 'All Ladders' || sel === '__ALL__') {
        // When showing all players, we need to get ladder names
        try {
          const allLadders = await window.API.getAllLadders();
          console.log('All ladders data:', allLadders);
          Object.values(allLadders).forEach(ladder => {
            ladderNames[ladder.slug] = ladder.name;
          });
          console.log('Ladder names mapping:', ladderNames);
        } catch (error) {
          console.error('Error loading ladder names:', error);
        }
    }

    paginatedRows.forEach(p => {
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
        <td>${window.Utils ? window.Utils.escapeHtml(p.name || '') : (p.name || '')}</td>
        ${(window.isLadderManagerMode && !isWelcomeZone) ? '' : `<td class="ladder-data">${window.Utils ? window.Utils.escapeHtml(ladderDisplay) : ladderDisplay}</td>`}
        <td>${window.Utils ? window.Utils.escapeHtml(displayEmail) : displayEmail}</td>
        <td>${window.Utils ? window.Utils.escapeHtml(p.phone || '') : (p.phone || '')}</td>
        <td>${window.Utils ? window.Utils.escapeHtml(p.notes || '') : (p.notes || '')}</td>
        <td><span style="color:var(--success)">active</span></td>
        <td>
          <button class="button action" data-action="edit" data-player-id="${p.id}">Edit</button>
          <button class="button action" data-action="delete" data-player-id="${p.id}">Delete</button>
        </td>`;
      tbody.appendChild(tr);
    });

    // Add pagination controls if there are multiple pages
    if (totalPages > 1) {
      // Remove existing pagination if it exists
      const existingPagination = document.querySelector('#player-management-pagination');
      if (existingPagination) {
        existingPagination.remove();
      }
      
      // Create pagination container
      const pagination = document.createElement('div');
      pagination.id = 'player-management-pagination';
      pagination.className = 'pagination';
      
      // Page info
      const pageInfo = document.createElement('span');
      pageInfo.textContent = `Page ${page} of ${totalPages}`;
      pageInfo.className = 'page-info';
      pagination.appendChild(pageInfo);
      
      // Separator
      const separator = document.createElement('span');
      separator.textContent = '|';
      pagination.appendChild(separator);
      
      // Page numbers
      const startPage = Math.max(1, page - 2);
      const endPage = Math.min(totalPages, page + 2);
      
      for (let i = startPage; i <= endPage; i++) {
        const pageLink = document.createElement('a');
        pageLink.textContent = i;
        pageLink.href = '#';
        pageLink.className = i === page ? 'page-link active' : 'page-link';
        pageLink.addEventListener('click', (e) => {
          e.preventDefault();
          renderPlayerManagement(i);
        });
        pagination.appendChild(pageLink);
      }
      
      // Insert pagination after the player management table
      const playerManagementCard = tbody.closest('.card');
      if (playerManagementCard) {
        playerManagementCard.appendChild(pagination);
      }
    } else {
      // Remove pagination if there's only one page
      const existingPagination = document.querySelector('#player-management-pagination');
      if (existingPagination) {
        existingPagination.remove();
      }
    }

    // Add event listeners for edit/delete buttons
    // Event listeners are handled by event delegation in main-complete.js
    // No need for direct event listeners here
  }

  async function renderBoard(page = 1) {
    console.log('Rendering leaderboard for currentOrg:', window.currentOrg, 'page:', page);
    const tbody = document.querySelector('#boardBody');
    if (!tbody) {
      console.log('boardBody element not found');
      return;
    }
    tbody.innerHTML = '';
    
    // Add/remove CSS class based on whether specific ladder is selected
    const table = tbody.closest('table');
    if (table) {
      const isSpecificLadder = window.currentOrg && window.currentOrg !== '__ALL__' && window.currentOrg !== 'All Ladders';
      if (isSpecificLadder) {
        table.classList.add('specific-ladder-selected');
      } else {
        table.classList.remove('specific-ladder-selected');
      }
    }
    
    // Use cached data if available, otherwise fetch fresh
    let rows = [];
    
    if (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') {
      // Show all players from all ladders
      console.log('Loading all players from all ladders for leaderboard');
      try {
        const resp = await window.API.apiGet('endpoints/players.php?ladder=all');
        rows = resp.players || [];
        console.log('Loaded', rows.length, 'players from all ladders');
      } catch (error) {
        console.error('Error loading all players for leaderboard:', error);
        rows = [];
      }
    } else {
      // Show players from specific ladder
      if (window.players && Array.isArray(window.players) && window.players.length > 0) {
        rows = window.players;
      } else {
        const slug = window.Utils ? window.Utils.toSlug(window.currentOrg) : window.currentOrg.toLowerCase().replace(/\s+/g, '-');
        try {
          const resp = await window.API.apiGet(`endpoints/players.php?ladder=${slug}`);
          rows = (resp.players || []).map(p => ({ ...p, org: window.currentOrg }));
        } catch (error) {
          console.error('Error loading players for leaderboard:', error);
          rows = [];
        }
      }
    }

    const rankedCount = rows.filter(p => p.rank != null).length;

    if (!Array.isArray(rows) || rows.length === 0) {
      const tr = document.createElement('tr');
      const colspan = 8; // Standard 8 columns
      tr.innerHTML = `<td colspan="${colspan}" class="muted">No members found yet.</td>`;
      tbody.appendChild(tr);
      return;
    }

    console.log('Rendering', rows.length, 'players in leaderboard');
    
    // Sort players by rank first, then by name for unranked players
    rows.sort((a, b) => {
      const aRank = parseInt(a.rank);
      const bRank = parseInt(b.rank);
      
      // If both have valid ranks, sort by rank (lower rank number = higher position)
      if (!isNaN(aRank) && !isNaN(bRank)) {
        return aRank - bRank;
      }
      
      // If only one has a valid rank, ranked player comes first
      if (!isNaN(aRank) && isNaN(bRank)) {
        return -1;
      }
      if (isNaN(aRank) && !isNaN(bRank)) {
        return 1;
      }
      
      // If neither has a valid rank, sort by name (alphabetical)
      return (a.name || '').localeCompare(b.name || '');
    });
    
    // Apply pagination - show 6 records per page
    const pageSize = 6;
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedRows = rows.slice(startIndex, endIndex);
    const totalPages = Math.ceil(rows.length / pageSize);
    
    console.log(`Showing page ${page} of ${totalPages} (${paginatedRows.length} of ${rows.length} players)`);
    
    // Get ladder names for display when showing all ladders
    let ladderNames = {};
    if (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') {
      try {
        const allLadders = await window.API.getAllLadders();
        console.log('All ladders data for leaderboard:', allLadders);
        Object.values(allLadders).forEach(ladder => {
          ladderNames[ladder.slug] = ladder.name;
        });
        console.log('Ladder names mapping for leaderboard:', ladderNames);
      } catch (error) {
        console.error('Error loading ladder names:', error);
      }
    }
    
    paginatedRows.forEach(p => {
      const rankText = (p.rank == null ? 'N/R' : p.rank);
      const tr = document.createElement('tr');
      
      // Determine ladder display name
      let ladderDisplay = '';
      if (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') {
        // When showing all ladders, show the actual ladder name for each player
        console.log('Player ladder data:', {
          playerName: p.name,
          ladder: p.ladder,
          ladder_slug: p.ladder_slug,
          ladder_name: p.ladder_name,
          ladderNames: ladderNames,
          mappedName: ladderNames[p.ladder]
        });
        ladderDisplay = ladderNames[p.ladder] || p.ladder || 'Unknown Ladder';
      } else {
        // When showing specific ladder, show the actual ladder name from player data
        ladderDisplay = p.ladder_name || p.ladder || window.currentOrg || '';
      }
      
      tr.innerHTML = `
        <td>${rankText}</td>
        <td>${window.Utils ? window.Utils.escapeHtml(p.name) : (p.name || '')}</td>
        <td class="hide-mobile ladder-name-data">${window.Utils ? window.Utils.escapeHtml(ladderDisplay) : ladderDisplay}</td>
        <td class="hide-mobile">${p.wins_m || 0}</td>
        <td class="hide-mobile">${p.losses_m || 0}</td>
        <td class="hide-tablet">${p.forfeits || 0}</td>
        <td>${p.points || 0}</td>
        <td class="hide-mobile">${p.matches || 0}</td>`;
      tbody.appendChild(tr);
    });
    
    // Add pagination controls if there are multiple pages
    if (totalPages > 1) {
      // Check if we should show pagination for player/guest users
      const isPlayerOrGuest = document.body.classList.contains('player-mode') || document.body.classList.contains('guest-mode');
      const leaderboardSection = document.getElementById('leaderboard-section');
      const isTableViewActive = leaderboardSection && leaderboardSection.classList.contains('table-view-active');
      
      // Show pagination for admins, or for players/guests only when in table view
      const shouldShowPagination = !isPlayerOrGuest || isTableViewActive;
      
      if (shouldShowPagination) {
        // Remove existing pagination if it exists
        const existingPagination = document.querySelector('#leaderboard-pagination');
        if (existingPagination) {
          existingPagination.remove();
        }
        
        // Create pagination container
        const pagination = document.createElement('div');
        pagination.id = 'leaderboard-pagination';
        pagination.className = 'pagination';
        
        // Page info
        const pageInfo = document.createElement('span');
        pageInfo.textContent = `Page ${page} of ${totalPages}`;
        pageInfo.className = 'page-info';
        pagination.appendChild(pageInfo);
        
        // Separator
        const separator = document.createElement('span');
        separator.textContent = '|';
        pagination.appendChild(separator);
        
        // Page numbers
        const startPage = Math.max(1, page - 2);
        const endPage = Math.min(totalPages, page + 2);
        
        for (let i = startPage; i <= endPage; i++) {
          const pageLink = document.createElement('a');
          pageLink.textContent = i;
          pageLink.href = '#';
          pageLink.className = i === page ? 'page-link active' : 'page-link';
          pageLink.addEventListener('click', (e) => {
            e.preventDefault();
            renderBoard(i);
          });
          pagination.appendChild(pageLink);
        }
        
        // Insert pagination after the leaderboard table
        const leaderboardCard = tbody.closest('.card');
        if (leaderboardCard) {
          leaderboardCard.appendChild(pagination);
        }
      } else {
        // Hide pagination for players/guests in card view
        const existingPagination = document.querySelector('#leaderboard-pagination');
        if (existingPagination) {
          existingPagination.remove();
        }
      }
    } else {
      // Remove pagination if there's only one page
      const existingPagination = document.querySelector('#leaderboard-pagination');
      if (existingPagination) {
        existingPagination.remove();
      }
    }
  }

  // Helper functions for challenge creation logic
  function getPlayersInPendingChallenges() {
    const pending = Array.isArray(window.pending) ? window.pending : [];
    const playersInPending = new Set();
    pending.forEach(challenge => {
      playersInPending.add(String(challenge.challenger_id));
      playersInPending.add(String(challenge.defender_id));
    });
    return playersInPending;
  }

  async function getRankedForOrg(org) {
    // Use database data instead of ui.players
    const players = await getPlayersForLadder(org);
    // Only assign ranks to players who have actually played matches and have a rank
    const rankedPlayers = players.filter(p => (p.matches || 0) > 0 && p.rank != null);
    // Sort by rank (1, 2, 3, etc.) and map to expected format with rid field
    return rankedPlayers.sort((a, b) => (a.rank || 999) - (b.rank || 999))
      .map(p => ({ ...p, rid: p.id })); // Map id to rid for compatibility
  }

  async function getBottomTwo(org) {
    const ranked = await getRankedForOrg(org);
    const n = ranked.length;
    if (n === 0) return [];
    if (n === 1) return ranked;
    return [ranked[n-2], ranked[n-1]];
  }

  async function eligibleDefenders(currentOrg, challengerRid) {
    const roster = await getPlayersForLadder(currentOrg);
    const rankedPlayers = roster.filter(p => p.rank != null && (p.matches || 0) > 0)
      .sort((a, b) => a.rank - b.rank)
      .map(p => ({ ...p, rid: p.id }));
    const rankedCount = rankedPlayers.length;
    const challOnBoardIdx = rankedPlayers.findIndex(p => String(p.rid) === String(challengerRid));
    const challengerIsRanked = challOnBoardIdx !== -1;

    if (rankedCount === 0) {
      // Check if this is the very first match in the ladder using database data
      const hasCompletedMatches = (window.completed || []).length > 0;
      const hasPendingMatches = (window.pending || []).length > 0;
      
      // Only allow unranked vs unranked for the very first match
      if (!hasCompletedMatches && !hasPendingMatches) {
        return roster.filter(r => String(r.id) !== String(challengerRid)).map(r => String(r.id));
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

    if (challengerIsRanked) {
      const c = rankedPlayers[challOnBoardIdx];
      const start = Math.max(1, c.rank - 2);
      const end = c.rank - 1;
      const elig = rankedPlayers.filter(p => p.rank >= start && p.rank <= end).map(p => String(p.rid));
      return elig;
    } else {
      const bottomTwo = await getBottomTwo(currentOrg);
      return bottomTwo.map(p => String(p.rid));
    }
  }

  async function getPlayersForLadder(ladderName) {
    try {
      // Convert ladder name to slug for comparison
      const ladderSlug = window.Utils ? window.Utils.toSlug(ladderName) : ladderName.toLowerCase().replace(/\s+/g, '-');
      
      const resp = await window.API.apiGet(`endpoints/players.php?ladder=${ladderSlug}`);
      return resp.players || [];
    } catch (error) {
      console.error('Error loading players for ladder:', error);
      return [];
    }
  }

  async function renderSelects() {
    console.log('Rendering challenge selects...');
    const csel = document.querySelector('#challengerSel');
    const dsel = document.querySelector('#defenderSel');
    if (!csel || !dsel) {
      console.log('Challenge select elements not found');
      return;
    }

    // Check if we're on "All Ladders" - disable challenge creation
    if (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') {
      document.querySelector('#createChallengeBtn')?.setAttribute('disabled', 'disabled');
      csel.innerHTML = `<option value="">Challenger…</option>`;
      dsel.innerHTML = `<option value="">Defender…</option>`;
      console.log('Challenge creation disabled for "All Ladders"');
      return;
    }

    // Enable challenge creation for specific ladders
    document.querySelector('#createChallengeBtn')?.removeAttribute('disabled');

    // Show/hide role selection based on user role
    if (window.userRole === 'guest') {
      // Show new role selection interface for guests
      const roleSelection = document.getElementById('guest-role-selection');
      if (roleSelection) {
        roleSelection.style.display = 'block';
      }
      
      // Hide old toggle
      const toggle = document.getElementById('guest-role-toggle');
      if (toggle) {
        toggle.style.display = 'none';
      }
      
      // Setup new role selection if not already done
      if (!window.newRoleSelectionSetup) {
        setupGuestRoleSelection();
        window.newRoleSelectionSetup = true;
      }
    } else if (window.userRole === 'player') {
      // Show old toggle for regular players
      const toggle = document.getElementById('guest-role-toggle');
      if (toggle) {
        toggle.style.display = 'block';
      }
      
      // Hide new role selection
      const roleSelection = document.getElementById('guest-role-selection');
      if (roleSelection) {
        roleSelection.style.display = 'none';
      }
    } else {
      // Hide both for admin users
      const toggle = document.getElementById('guest-role-toggle');
      if (toggle) {
        toggle.style.display = 'none';
      }
      const roleSelection = document.getElementById('guest-role-selection');
      if (roleSelection) {
        roleSelection.style.display = 'none';
      }
    }

    // Check if current user is in pending challenges
    const currentUserId = window.userRole === 'guest' ? '83' : (window.userRole === 'player' ? window.playerId : window.userLadderId);
    const isUserInPendingChallenge = await checkUserInPendingChallenge(currentUserId);
    
    if (isUserInPendingChallenge) {
      // User is in a pending challenge - disable challenge creation
      csel.innerHTML = `<option value="">⏳ You have a pending challenge</option>`;
      dsel.innerHTML = `<option value="">⏳ You have a pending challenge</option>`;
      csel.disabled = true;
      dsel.disabled = true;
      csel.style.backgroundColor = '#f3f4f6';
      dsel.style.backgroundColor = '#f3f4f6';
      document.querySelector('#createChallengeBtn')?.setAttribute('disabled', 'disabled');
      console.log('Challenge creation disabled - user has pending challenge');
      return;
    }

    // Check if this is a guest user or regular player - handle both challenger and defender modes
    if (window.userRole === 'guest' || window.userRole === 'player') {
      // Initialize mode if not set
      if (window.userRole === 'guest' && !window.guestMode) {
        window.guestMode = 'challenger';
      }
      if (window.userRole === 'player' && !window.playerMode) {
        window.playerMode = 'challenger';
      }
      
      // Check if current user is rank 1 first
      const rankedPlayers = await getRankedForOrg(window.currentOrg);
      const currentUserId = window.userRole === 'guest' ? '83' : String(window.playerId);
      const currentUserRank = rankedPlayers.find(p => String(p.rid) === String(currentUserId))?.rank;
      const isCurrentUserRank1 = currentUserRank === 1;
      
      // Debug logging for guest users and regular players
      console.log('User Rank Check:', {
        currentUserId,
        userRole: window.userRole,
        currentUserRank,
        isCurrentUserRank1,
        guestMode: window.guestMode,
        playerMode: window.playerMode,
        rankedPlayers: rankedPlayers.map(p => ({ id: p.rid, rank: p.rank }))
      });
      
      if (isCurrentUserRank1) {
        // Current user is rank 1 - show special message and start over option
        csel.innerHTML = `<option value="">🏆 You are in 1st place!</option>`;
        csel.disabled = true;
        csel.style.backgroundColor = '#f3f4f6';
        
        // Show start over message and button
        showRank1Message();
        return;
      } else {
        // Handle both challenger and defender modes
        if ((window.userRole === 'guest' && window.guestMode === 'challenger') || 
            (window.userRole === 'player' && window.playerMode === 'challenger')) {
          // Mode 1: Current user as Challenger, Others as Defenders
          const currentUserId = window.userRole === 'guest' ? '83' : String(window.playerId);
          const currentUserName = window.userRole === 'guest' ? 'Guest Player' : 'You';
          csel.innerHTML = `<option value="${currentUserId}">${currentUserName}</option>`;
          csel.disabled = true; // Disable challenger dropdown
          csel.style.backgroundColor = '#f3f4f6'; // Visual indication it's disabled
          
          // Populate defender options immediately
          await updateDefenderOptions();
        } else if ((window.userRole === 'guest' && window.guestMode === 'defender') || 
                   (window.userRole === 'player' && window.playerMode === 'defender')) {
          // Mode 2: Others as Challengers, Current user as Defender
          const currentUserId = window.userRole === 'guest' ? '83' : String(window.playerId);
          const currentUserName = window.userRole === 'guest' ? 'Guest Player' : 'You';
          dsel.innerHTML = `<option value="${currentUserId}">${currentUserName}</option>`;
          dsel.disabled = true; // Disable defender dropdown
          dsel.style.backgroundColor = '#f3f4f6'; // Visual indication it's disabled
          
          // Enable challenger dropdown for defender mode
          csel.disabled = false;
          csel.style.backgroundColor = ''; // Remove disabled styling
          
          // Populate challenger options immediately
          await populateChallengerDropdown();
        }
      }
    } else {
      // For admin users, initialize with empty dropdowns
      csel.innerHTML = `<option value="">Challenger…</option>`;
      dsel.innerHTML = `<option value="">Defender…</option>`;
      
      // Add click event listener to challenger dropdown to populate it when clicked
      csel.addEventListener('click', async () => {
        // Only populate if it's still showing just the placeholder
        if (csel.children.length === 1 && csel.children[0].value === '') {
          await populateChallengerDropdown();
        }
      });
    }

    // Add change event listener for when challenger is selected
    csel.addEventListener('change', async () => {
      if (csel.value) {
        await updateDefenderOptions();
      } else {
        dsel.innerHTML = `<option value="">Defender…</option>`;
      }
    });

    console.log('Challenge selects initialized');
  }


  function showRank1Message() {
    // Create or update the rank 1 message
    let messageDiv = document.getElementById('rank1Message');
    if (!messageDiv) {
      messageDiv = document.createElement('div');
      messageDiv.id = 'rank1Message';
      messageDiv.style.cssText = `
        background: #14b8a6;
        color: #1f2937;
        padding: 20px;
        border-radius: 8px;
        margin: 15px 0;
        text-align: center;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      `;
      
      // Insert after the challenger dropdown
      const challengerContainer = document.querySelector('#challengerSel')?.parentElement;
      if (challengerContainer) {
        challengerContainer.insertAdjacentElement('afterend', messageDiv);
      }
    }
    
    messageDiv.innerHTML = `
      <h3 style="margin: 0 0 10px 0; font-size: 18px; color: #1f2937;">🏆 Congratulations! You're in 1st Place!</h3>
      <p style="margin: 0; font-size: 14px; color: #1f2937; opacity: 0.9;">
        Rank 1 players cannot challenge anyone - you're already at the top!
      </p>
    `;
    
  }
  
  async function startOverRankings() {
    try {
      // Show loading state
      const startOverBtn = document.getElementById('startOverBtn');
      if (startOverBtn) {
        startOverBtn.textContent = '🔄 Resetting...';
        startOverBtn.disabled = true;
      }
      
      // Reset player statistics
      const response = await fetch('reset_player_statistics.php', {
        method: 'GET'
      });
      
      if (response.ok) {
        // Clear cached data
        window.completed = [];
        window.pending = [];
        window.players = [];
        
        // Refresh the page to reload all data
        window.location.reload();
      } else {
        alert('Error resetting rankings. Please try again.');
        if (startOverBtn) {
          startOverBtn.textContent = '🔄 Start Over';
          startOverBtn.disabled = false;
        }
      }
    } catch (error) {
      console.error('Error starting over:', error);
      alert('Error resetting rankings. Please try again.');
      if (startOverBtn) {
        startOverBtn.textContent = '🔄 Start Over';
        startOverBtn.disabled = false;
      }
    }
  }

  async function populateChallengerDropdown() {
    const csel = document.querySelector('#challengerSel');
    const dsel = document.querySelector('#defenderSel');
    
    try {
      // Get players currently in pending challenges
      const playersInPending = getPlayersInPendingChallenges();
      
      // Check if this is the very first match in the ladder using database data
      const hasCompletedMatches = (window.completed || []).length > 0;
      const hasPendingMatches = (window.pending || []).length > 0;
      const rankedPlayers = await getRankedForOrg(window.currentOrg);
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
          const players = await getPlayersForLadder(window.currentOrg);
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
          const players = await getPlayersForLadder(window.currentOrg);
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
        // If no ranked players, allow any player to challenge for the first match
        // This handles clean slate scenarios (after reset, new ladder, etc.)
        const players = await getPlayersForLadder(window.currentOrg);
        availableChallengers = players.filter(r => {
          // If guest user is in defender mode, exclude Guest Player from challenger options
          if (window.userRole === 'guest' && window.guestMode === 'defender' && String(r.id) === '83') {
            return false;
          }
          // If regular player is in defender mode, exclude current player from challenger options
          if (window.userRole === 'player' && window.playerMode === 'defender' && String(r.id) === String(window.playerId)) {
            return false;
          }
          return !playersInPending.has(String(r.id));
        });
      } else {
        // Normal case: only players who can challenge others (exclude rank 1)
        const players = await getPlayersForLadder(window.currentOrg);
        const rankedPlayers = await getRankedForOrg(window.currentOrg);
        
        // Check if current user is rank 1
        const currentUserId = window.userRole === 'guest' ? '83' : String(window.playerId);
        const currentUserRank = rankedPlayers.find(p => String(p.rid) === String(currentUserId))?.rank;
        const isCurrentUserRank1 = currentUserRank === 1;
        
        // Debug logging
        console.log('Rank 1 Check Debug:', {
          currentUserId,
          userRole: window.userRole,
          currentUserRank,
          isCurrentUserRank1,
          rankedPlayers: rankedPlayers.map(p => ({ id: p.rid, rank: p.rank }))
        });
        
        if (isCurrentUserRank1 && window.userRole === 'guest' && window.guestMode === 'challenger') {
          // Guest Player is rank 1 AND in challenger mode - show special message and start over option
          csel.innerHTML = `<option value="">🏆 You are in 1st place!</option>`;
          csel.disabled = true;
          csel.style.backgroundColor = '#f3f4f6';
        } else if (isCurrentUserRank1 && window.userRole === 'player' && window.playerMode === 'challenger') {
          // Regular Player is rank 1 AND in challenger mode - show special message and start over option
          csel.innerHTML = `<option value="">🏆 You are in 1st place!</option>`;
          csel.disabled = true;
          csel.style.backgroundColor = '#f3f4f6';
          
          // Show start over message and button
          showRank1Message();
          return;
        }
        
        // Filter out only rank 1 players (they can't challenge anyone)
        availableChallengers = players.filter(r => {
          const playerRank = rankedPlayers.find(p => String(p.rid) === String(r.id))?.rank;
          const isRank1 = playerRank === 1;
          
          // If guest user is in defender mode, exclude Guest Player from challenger options
          if (window.userRole === 'guest' && window.guestMode === 'defender' && String(r.id) === '83') {
            return false;
          }
          // If regular player is in defender mode, exclude current player from challenger options
          if (window.userRole === 'player' && window.playerMode === 'defender' && String(r.id) === String(window.playerId)) {
            return false;
          }
          
          // Allow all players except Rank 1 (players can have multiple pending challenges)
          return !isRank1;
        });
      }
      
      const cOpts = availableChallengers.map(r=>`<option value="${String(r.id)}">${window.Utils ? window.Utils.escapeHtml(r.name) : r.name}</option>`).join('');
      csel.innerHTML = `<option value="">Challenger…</option>${cOpts}`;
      
      // Hide rank 1 message if it exists (user is not rank 1)
      const rank1Message = document.getElementById('rank1Message');
      if (rank1Message) {
        rank1Message.style.display = 'none';
      }
      
      // Restore form draft if available (but not for guest users or regular players in defender mode)
      if (!(window.userRole === 'guest' && window.guestMode === 'defender') && 
          !(window.userRole === 'player' && window.playerMode === 'defender')) {
        const draft = window.Utils ? window.Utils.getDraftForm('challenge') : null;
        if (draft) {
          if (draft.challengerRid && csel.querySelector(`option[value="${draft.challengerRid}"]`)) {
            csel.value = draft.challengerRid;
            await updateDefenderOptions();
            if (draft.defenderRid && dsel.querySelector(`option[value="${draft.defenderRid}"]`)) {
              dsel.value = draft.defenderRid;
            }
          }
        }
      }
      
      // Add event listeners to save form drafts (but not for guest users or regular players in defender mode)
      if (!(window.userRole === 'guest' && window.guestMode === 'defender') && 
          !(window.userRole === 'player' && window.playerMode === 'defender')) {
        csel.addEventListener('change', () => {
          const formData = {
            challengerRid: csel.value,
            defenderRid: dsel.value,
            ladder: window.currentOrg
          };
          if (window.Utils && window.Utils.saveDraftForm) {
            window.Utils.saveDraftForm('challenge', formData);
          }
        });
        
        dsel.addEventListener('change', () => {
          const formData = {
            challengerRid: csel.value,
            defenderRid: dsel.value,
            ladder: window.currentOrg
          };
          if (window.Utils && window.Utils.saveDraftForm) {
            window.Utils.saveDraftForm('challenge', formData);
          }
        });
      }

      console.log('Challenger dropdown populated with', availableChallengers.length, 'eligible challengers');

    } catch (error) {
      console.error('Error loading players for challenge creation:', error);
      csel.innerHTML = `<option value="">Error loading players</option>`;
      dsel.innerHTML = `<option value="">Defender…</option>`;
    }
  }

  async function updateDefenderOptions() {
    const csel = document.querySelector('#challengerSel');
    const dsel = document.querySelector('#defenderSel');
    if (!csel || !dsel) return;

    // If guest user is in defender mode, keep defender dropdown disabled
    if (window.userRole === 'guest' && window.guestMode === 'defender') {
      dsel.innerHTML = `<option value="83">Guest Player</option>`;
      dsel.disabled = true;
      dsel.style.backgroundColor = '#f3f4f6';
      return;
    }

    // If regular player is in defender mode, keep defender dropdown disabled
    if (window.userRole === 'player' && window.playerMode === 'defender') {
      dsel.innerHTML = `<option value="${window.playerId}">You</option>`;
      dsel.disabled = true;
      dsel.style.backgroundColor = '#f3f4f6';
      return;
    }

    // If guest user is in challenger mode, filter defenders based on guest's rank
    if (window.userRole === 'guest' && window.guestMode === 'challenger') {
      const rankedPlayers = await getRankedForOrg(window.currentOrg);
      const guestPlayerId = '83';
      const guestPlayerRank = rankedPlayers.find(p => String(p.rid) === String(guestPlayerId))?.rank;
      
      if (guestPlayerRank === null || guestPlayerRank === undefined) {
        // Guest is unranked - can challenge other unranked or bottom 2 ranked
        const hasCompletedMatches = (window.completed || []).length > 0;
        const hasPendingMatches = (window.pending || []).length > 0;
        
        if (!hasCompletedMatches && !hasPendingMatches) {
          // First match - can challenge other unranked players
          const players = await getPlayersForLadder(window.currentOrg);
          const unrankedPlayers = players.filter(p => {
            const playerRank = rankedPlayers.find(r => String(r.rid) === String(p.id))?.rank;
            return !playerRank && String(p.id) !== '83'; // Exclude guest player
          });
          
          const dOpts = unrankedPlayers.map(r => `<option value="${String(r.id)}">${window.Utils ? window.Utils.escapeHtml(r.name) : r.name}</option>`).join('');
          dsel.innerHTML = `<option value="">Defender…</option>${dOpts}`;
        } else {
          // Can only challenge bottom 2 ranked players
          const rankedPlayersList = rankedPlayers.sort((a, b) => a.rank - b.rank);
          const bottomTwo = rankedPlayersList.slice(-2);
          
          const dOpts = bottomTwo.map(r => `<option value="${String(r.rid)}">${window.Utils ? window.Utils.escapeHtml(r.name) : r.name}</option>`).join('');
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
        
        const dOpts = eligibleDefenders.map(r => `<option value="${String(r.rid)}">${window.Utils ? window.Utils.escapeHtml(r.name) : r.name}</option>`).join('');
        dsel.innerHTML = `<option value="">Defender…</option>${dOpts}`;
      }
      
      dsel.disabled = false;
      dsel.style.backgroundColor = '';
      return;
    }

    // If regular player is in challenger mode, filter defenders based on player's rank
    if (window.userRole === 'player' && window.playerMode === 'challenger') {
      const rankedPlayers = await getRankedForOrg(window.currentOrg);
      const playerId = String(window.playerId);
      const playerRank = rankedPlayers.find(p => String(p.rid) === String(playerId))?.rank;
      
      if (playerRank === null || playerRank === undefined) {
        // Player is unranked - can challenge other unranked or bottom 2 ranked
        const hasCompletedMatches = (window.completed || []).length > 0;
        const hasPendingMatches = (window.pending || []).length > 0;
        
        if (!hasCompletedMatches && !hasPendingMatches) {
          // First match - can challenge other unranked players
          const players = await getPlayersForLadder(window.currentOrg);
          const unrankedPlayers = players.filter(p => {
            const playerRank = rankedPlayers.find(r => String(r.rid) === String(p.id))?.rank;
            return !playerRank && String(p.id) !== String(window.playerId); // Exclude current player
          });
          
          const dOpts = unrankedPlayers.map(r => `<option value="${String(r.id)}">${window.Utils ? window.Utils.escapeHtml(r.name) : r.name}</option>`).join('');
          dsel.innerHTML = `<option value="">Defender…</option>${dOpts}`;
        } else {
          // Can only challenge bottom 2 ranked players
          const rankedPlayersList = rankedPlayers.sort((a, b) => a.rank - b.rank);
          const bottomTwo = rankedPlayersList.slice(-2);
          
          const dOpts = bottomTwo.map(r => `<option value="${String(r.rid)}">${window.Utils ? window.Utils.escapeHtml(r.name) : r.name}</option>`).join('');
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
        
        const dOpts = eligibleDefenders.map(r => `<option value="${String(r.rid)}">${window.Utils ? window.Utils.escapeHtml(r.name) : r.name}</option>`).join('');
        dsel.innerHTML = `<option value="">Defender…</option>${dOpts}`;
      }
      
      dsel.disabled = false;
      dsel.style.backgroundColor = '';
      return;
    }

    if (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') {
      document.querySelector('#createChallengeBtn')?.setAttribute('disabled','disabled');
      dsel.innerHTML = `<option value="">Defender</option>`;
      dsel.disabled = true;
      return;
    }

    const chalRid = csel.value;
    const rankedPlayers = await getRankedForOrg(window.currentOrg);
    const rankedCount = rankedPlayers.length;

    if (!chalRid) {
      if (rankedCount === 0) {
        // Check if this is the very first match in the ladder using database data
        const hasCompletedMatches = (window.completed || []).length > 0;
        const hasPendingMatches = (window.pending || []).length > 0;
        
        if (!hasCompletedMatches && !hasPendingMatches) {
          // Get players currently in pending challenges
          const playersInPending = getPlayersInPendingChallenges();

          // Get all players for this ladder
          const allPlayers = await getPlayersForLadder(window.currentOrg);

          // For unranked players (first match), allow any other player as defender
          const availableDefenders = allPlayers;

          const opts = availableDefenders.map(r => `<option value="${String(r.id)}">${window.Utils ? window.Utils.escapeHtml(r.name) : r.name}</option>`).join('');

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

    let orgForElig = window.currentOrg;
    if (orgForElig === 'All Ladders' || orgForElig === '__ALL__') {
      const all = window.rosterAll || {};
      const rec = Object.values(all).find(r => String(r.id) === String(chalRid));
      orgForElig = rec ? rec.org : window.currentOrg;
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
      return `<option value="${rid}">${window.Utils ? window.Utils.escapeHtml(playerName) : playerName}</option>`;
    }).join('');
    dsel.innerHTML = `<option value="">Defender…</option>${opts}`;
    dsel.disabled = false;
  }

  function renderPending(page = 1) {
    console.log('Rendering pending challenges... page:', page);
    const tb = document.querySelector('#pendingBody');
    if (!tb) {
      console.log('pendingBody element not found');
      return;
    }
    tb.innerHTML = '';
    
    const pendingTable = tb.closest('table');
    const pendingThead = pendingTable?.querySelector('thead');
    
    // Show/hide ladder column header based on current selection
    const ladderHeader = pendingThead?.querySelector('th.hide-mobile');
    if (ladderHeader) {
      ladderHeader.style.display = (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') ? '' : 'none';
    }
    const helperText = pendingTable?.closest('.card')?.querySelector('.helper-text');

    if (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') {
      document.querySelector('#createChallengeBtn')?.setAttribute('disabled', 'disabled');
      const all = Array.isArray(window.pending) ? window.pending : [];
      const completedMatchIds = new Set((window.completed || []).map(match => match.challenge_id || match.id));
      const filtered = all.filter(challenge => !completedMatchIds.has(challenge.id));
      
      if (filtered.length === 0) {
        const colspan = (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') ? '9' : '8';
        tb.innerHTML = `<tr><td colspan="${colspan}" class="muted">No active challenges.</td></tr>`;
        if (pendingThead) pendingThead.style.display = 'none';
        if (helperText) helperText.style.display = 'none';
      } else {
        // Show all pending challenges when "All Ladders" is selected
        if (pendingThead) pendingThead.style.display = '';
        if (helperText) helperText.style.display = '';
        
        // Apply pagination - show 6 records per page
        const pageSize = 6;
        const startIndex = (page - 1) * pageSize;
        const endIndex = startIndex + pageSize;
        const paginatedRows = filtered.slice(startIndex, endIndex);
        const totalPages = Math.ceil(filtered.length / pageSize);
        
        console.log(`Showing page ${page} of ${totalPages} (${paginatedRows.length} of ${filtered.length} pending challenges from all ladders)`);
        
        // Render all pending challenges from all ladders
        const findRosterById = (rid) => {
          const found = (window.rosterAll || []).find(r => String(r.id) === String(rid));
          if (!found) {
            console.log('Player not found in roster for ID:', rid);
          }
          return found;
        };

        console.log('Rendering', paginatedRows.length, 'pending challenges from all ladders');

        paginatedRows.forEach((c) => {
          const createdRaw = c.createdAtISO ? new Date(c.createdAtISO) : null;
          const created = createdRaw && !Number.isNaN(createdRaw.getTime()) ? createdRaw : null;
          
          // Debug: Log challenge data
          console.log('Challenge data:', {
            id: c.id,
            challengerRid: c.challengerRid,
            defenderRid: c.defenderRid,
            challenger_name: c.challenger_name,
            defender_name: c.defender_name
          });
          
          const chName = (findRosterById(c.challengerRid)?.name) || c.challenger_name || '?';
          const dfName = (findRosterById(c.defenderRid)?.name) || c.defender_name || '?';
          const isScheduled = c.scheduledAt && c.scheduledAt.trim() !== '';
          
          const tr = document.createElement('tr');
          const ladderColumn = `<td class="hide-mobile">${window.Utils ? window.Utils.escapeHtml(c._org || '') : (c._org || '')}</td>`;
          
          tr.innerHTML = `
            ${ladderColumn}
            <td>${window.Utils ? window.Utils.escapeHtml(chName) : chName}</td>
            <td><input type="number" min="0" max="11" class="score-input" data-role="chScore" aria-label="Games won by ${window.Utils ? window.Utils.escapeHtml(chName) : chName}" placeholder=""></td>
            <td>${window.Utils ? window.Utils.escapeHtml(dfName) : dfName}</td>
            <td><input type="number" min="0" max="11" class="score-input" data-role="dfScore" aria-label="Games won by ${window.Utils ? window.Utils.escapeHtml(dfName) : dfName}" placeholder=""></td>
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
              <div class="actions">
                <button class="button action" data-act="record" data-id="${c.id}" data-chal="${c.challengerRid}" data-def="${c.defenderRid}" data-org="${window.Utils ? window.Utils.escapeHtml(c._org || '') : (c._org || '')}" aria-label="Record match result">Record</button>
                <button class="button action" data-act="forfeit" data-id="${c.id}" data-chal="${c.challengerRid}" data-def="${c.defenderRid}" data-org="${window.Utils ? window.Utils.escapeHtml(c._org || '') : (c._org || '')}" aria-label="Mark as forfeit">Forfeit</button>
                <button class="button action" data-act="cancel" data-id="${c.id}" data-org="${window.Utils ? window.Utils.escapeHtml(c._org || '') : (c._org || '')}" aria-label="Cancel challenge">Cancel</button>
              </div>
            </td>
          `;
          tb.appendChild(tr);
        });

        // Add pagination controls if there are multiple pages
        if (totalPages > 1) {
          // Remove existing pagination if it exists
          const existingPagination = document.querySelector('#pending-challenges-pagination');
          if (existingPagination) {
            existingPagination.remove();
          }
          
          // Create pagination container
          const pagination = document.createElement('div');
          pagination.id = 'pending-challenges-pagination';
          pagination.className = 'pagination';
          
          // Page info
          const pageInfo = document.createElement('span');
          pageInfo.textContent = `Page ${page} of ${totalPages}`;
          pageInfo.className = 'page-info';
          pagination.appendChild(pageInfo);
          
          // Separator
          const separator = document.createElement('span');
          separator.textContent = '|';
          pagination.appendChild(separator);
          
          // Page numbers
          const startPage = Math.max(1, page - 2);
          const endPage = Math.min(totalPages, page + 2);
          
          for (let i = startPage; i <= endPage; i++) {
            const pageLink = document.createElement('a');
            pageLink.textContent = i;
            pageLink.href = '#';
            pageLink.className = i === page ? 'page-link active' : 'page-link';
            pageLink.addEventListener('click', (e) => {
              e.preventDefault();
              renderPending(i);
            });
            pagination.appendChild(pageLink);
          }
          
          // Insert pagination after the pending challenges table
          const pendingChallengesCard = tb.closest('.card');
          if (pendingChallengesCard) {
            pendingChallengesCard.appendChild(pagination);
          }
        } else {
          // Remove pagination if there's only one page
          const existingPagination = document.querySelector('#pending-challenges-pagination');
          if (existingPagination) {
            existingPagination.remove();
          }
        }
      }
      return;
    }

    // Filter pending challenges for the selected ladder and exclude completed matches
    const all = Array.isArray(window.pending) ? window.pending : [];
    const completedMatchIds = new Set((window.completed || []).map(match => match.challenge_id || match.id));
    
    const filtered = all.filter(challenge => {
      // Match by org name, slug, or ladder name (case-insensitive)
      const currentOrgLower = (window.currentOrg || '').toLowerCase();
      const challengeOrgLower = (challenge.org || '').toLowerCase();
      const challengeOrgAltLower = (challenge._org || '').toLowerCase();
      const challengeLadderLower = (challenge.ladder_name || '').toLowerCase();
      
      // Normalize both strings by replacing spaces with hyphens and vice versa
      const normalizeString = (str) => str.replace(/[\s-]/g, '');
      const currentOrgNormalized = normalizeString(currentOrgLower);
      const challengeOrgNormalized = normalizeString(challengeOrgLower);
      const challengeOrgAltNormalized = normalizeString(challengeOrgAltLower);
      const challengeLadderNormalized = normalizeString(challengeLadderLower);
      
      const matchesOrg = challengeOrgNormalized === currentOrgNormalized || 
                        challengeOrgAltNormalized === currentOrgNormalized ||
                        challengeLadderNormalized === currentOrgNormalized ||
                        challenge.org === 'Pool Players Demo' && window.currentOrg === 'pool-players-demo';
      const isCompleted = completedMatchIds.has(challenge.id);
      
      return matchesOrg && !isCompleted;
    });

    if (filtered.length === 0) {
      const colspan = (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') ? '6' : '5';
      tb.innerHTML = `<tr><td colspan="${colspan}" class="muted">No active challenges for ${window.currentOrg}.</td></tr>`;
      if (pendingThead) pendingThead.style.display = 'none';
      if (helperText) helperText.style.display = 'none';
      return;
    }

    // Apply pagination - show 6 records per page
    const pageSize = 6;
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedRows = filtered.slice(startIndex, endIndex);
    const totalPages = Math.ceil(filtered.length / pageSize);
    
    console.log(`Showing page ${page} of ${totalPages} (${paginatedRows.length} of ${filtered.length} pending challenges)`);
    
    if (pendingThead) pendingThead.style.display = '';
    if (helperText) helperText.style.display = '';

    const findRosterById = (rid) => {
      const found = (window.rosterAll || []).find(r => String(r.id) === String(rid));
      if (!found) {
        console.log('Player not found in roster for ID:', rid);
      }
      return found;
    };

    console.log('Rendering', paginatedRows.length, 'pending challenges');

    paginatedRows.forEach((c) => {
      const createdRaw = c.createdAtISO ? new Date(c.createdAtISO) : null;
      const created = createdRaw && !Number.isNaN(createdRaw.getTime()) ? createdRaw : null;
      
      // Debug: Log challenge data
      console.log('Challenge data:', {
        id: c.id,
        challengerRid: c.challengerRid,
        defenderRid: c.defenderRid,
        challenger_name: c.challenger_name,
        defender_name: c.defender_name
      });
      
      const chName = (findRosterById(c.challengerRid)?.name) || c.challenger_name || '?';
      const dfName = (findRosterById(c.defenderRid)?.name) || c.defender_name || '?';
      const isScheduled = c.scheduledAt && c.scheduledAt.trim() !== '';
      
      const tr = document.createElement('tr');
      const ladderColumn = (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') ? 
        `<td class="hide-mobile">${window.Utils ? window.Utils.escapeHtml(c._org || '') : (c._org || '')}</td>` : '';
      
      tr.innerHTML = `
        ${ladderColumn}
        <td>${window.Utils ? window.Utils.escapeHtml(chName) : chName}</td>
        <td><input type="number" min="0" max="11" class="score-input" data-role="chScore" aria-label="Games won by ${window.Utils ? window.Utils.escapeHtml(chName) : chName}" placeholder=""></td>
        <td>${window.Utils ? window.Utils.escapeHtml(dfName) : dfName}</td>
        <td><input type="number" min="0" max="11" class="score-input" data-role="dfScore" aria-label="Games won by ${window.Utils ? window.Utils.escapeHtml(dfName) : dfName}" placeholder=""></td>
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
          <div class="actions">
            <button class="button action" data-act="record" data-id="${c.id}" data-chal="${c.challengerRid}" data-def="${c.defenderRid}" data-org="${window.Utils ? window.Utils.escapeHtml(c._org || '') : (c._org || '')}" aria-label="Record match result">Record</button>
            <button class="button action" data-act="forfeit" data-id="${c.id}" data-org="${window.Utils ? window.Utils.escapeHtml(c._org || '') : (c._org || '')}" aria-label="Mark as forfeit">Forfeit</button>
            <button class="button action" data-act="cancel" data-id="${c.id}" data-org="${window.Utils ? window.Utils.escapeHtml(c._org || '') : (c._org || '')}" aria-label="Cancel challenge">Cancel</button>
          </div>
        </td>
      `;
      tb.appendChild(tr);
    });
    
    // Update helper text based on scheduling status
    if (helperText) {
      helperText.innerHTML = 'The following challenges have been made but may not yet be scheduled.';
    }

    // Add pagination controls if there are multiple pages
    if (totalPages > 1) {
      // Remove existing pagination if it exists
      const existingPagination = document.querySelector('#pending-challenges-pagination');
      if (existingPagination) {
        existingPagination.remove();
      }
      
      // Create pagination container
      const pagination = document.createElement('div');
      pagination.id = 'pending-challenges-pagination';
      pagination.style.cssText = `
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 8px;
        margin: 20px 0;
        flex-wrap: wrap;
      `;
      
      // Previous button
      const prevBtn = document.createElement('button');
      prevBtn.textContent = '← Previous';
      prevBtn.className = 'button action';
      prevBtn.disabled = page === 1;
      prevBtn.style.cssText = 'padding: 6px 12px; font-size: 12px;';
      prevBtn.addEventListener('click', () => renderPending(page - 1));
      pagination.appendChild(prevBtn);
      
      // Page numbers
      const startPage = Math.max(1, page - 2);
      const endPage = Math.min(totalPages, page + 2);
      
      for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.textContent = i;
        pageBtn.className = i === page ? 'button primary' : 'button action';
        pageBtn.style.cssText = 'padding: 6px 10px; font-size: 12px; min-width: 32px;';
        pageBtn.addEventListener('click', () => renderPending(i));
        pagination.appendChild(pageBtn);
      }
      
      // Next button
      const nextBtn = document.createElement('button');
      nextBtn.textContent = 'Next →';
      nextBtn.className = 'button action';
      nextBtn.disabled = page === totalPages;
      nextBtn.style.cssText = 'padding: 6px 12px; font-size: 12px;';
      nextBtn.addEventListener('click', () => renderPending(page + 1));
      pagination.appendChild(nextBtn);
      
      // Page info
      const pageInfo = document.createElement('span');
      pageInfo.textContent = `Page ${page} of ${totalPages} (${filtered.length} total challenges)`;
      pageInfo.className = 'pagination-page-info';
      pageInfo.style.cssText = 'margin-left: 12px; color: #666;';
      pagination.appendChild(pageInfo);
      
      // Insert pagination after the pending challenges table
      const pendingChallengesCard = tb.closest('.card');
      if (pendingChallengesCard) {
        pendingChallengesCard.appendChild(pagination);
      }
    } else {
      // Remove pagination if there's only one page
      const existingPagination = document.querySelector('#pending-challenges-pagination');
      if (existingPagination) {
        existingPagination.remove();
      }
    }
  }

  function renderCompleted(page = 1) {
    console.log('Rendering completed challenges... page:', page);
    const tb = document.querySelector('#completedBody');
    if (!tb) {
      console.log('completedBody element not found');
      return;
    }
    tb.innerHTML = '';
    
    const completedTable = tb.closest('table');
    const completedThead = completedTable?.querySelector('thead');
    
    // Show/hide ladder column header based on current selection
    const ladderHeader = completedThead?.querySelector('th.hide-mobile');
    if (ladderHeader) {
      ladderHeader.style.display = (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') ? '' : 'none';
    }
    
    // Filter completed matches for the selected ladder
    const all = Array.isArray(window.completed) ? window.completed : [];
    const rows = (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') ? all : all.filter(match => match.org === window.currentOrg);
    
    if (rows.length === 0) {
      const colspan = (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') ? '6' : '5';
      const message = (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') ? 'No completed challenges yet.' : `No completed challenges for ${window.currentOrg}.`;
      tb.innerHTML = `<tr><td colspan="${colspan}" class="muted">${message}</td></tr>`;
      if (completedThead) completedThead.style.display = 'none';
      return;
    }

    // Apply pagination - show 6 records per page
    const pageSize = 6;
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedRows = rows.slice(startIndex, endIndex);
    const totalPages = Math.ceil(rows.length / pageSize);
    
    console.log(`Showing page ${page} of ${totalPages} (${paginatedRows.length} of ${rows.length} completed matches)`);
    
    if (completedThead) completedThead.style.display = '';
    
    console.log('Rendering', paginatedRows.length, 'completed matches');
    if (paginatedRows.length > 0) {
      console.log('Sample completed match data:', paginatedRows[0]);
    }
    
    paginatedRows.forEach((match) => {
      const orgLabel = (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') ? (match._org || '') : (window.currentOrg || '');
      const chalName = match.challengerName || (window.rosterAll || []).find(r => String(r.id) === String(match.challenger_id))?.name || `#${match.challenger_id || ''}`;
      const defName = match.defenderName || (window.rosterAll || []).find(r => String(r.id) === String(match.defender_id))?.name || `#${match.defender_id || ''}`;
      const winnerName = match.winner === 'C' ? chalName : (match.winner === 'D' ? defName : (match.winnerName || ''));
      
      let scoreText = '—';
      console.log('Match score data:', {
        isForfeit: match.isForfeit,
        challenger_score: match.challenger_score,
        defender_score: match.defender_score,
        winner: match.winner
      });
      
      if (match.isForfeit) {
        scoreText = `Forfeit (${winnerName || 'winner'})`;
      } else {
        const chalScoreVal = Number(match.challenger_score);
        const defScoreVal = Number(match.defender_score);
        if (Number.isFinite(chalScoreVal) && Number.isFinite(defScoreVal)) {
          scoreText = `${chalScoreVal} – ${defScoreVal}`;
        } else {
          console.log('Invalid scores:', { chalScoreVal, defScoreVal });
        }
      }
      
      const recordedIso = match.recordedAtISO || match.created_at || match.recorded_at;
      console.log('Recorded date data:', {
        recordedAtISO: match.recordedAtISO,
        created_at: match.created_at,
        recorded_at: match.recorded_at,
        recordedIso: recordedIso,
        isValidDate: recordedIso ? !isNaN(new Date(recordedIso).getTime()) : false
      });
      let recorded = '—';
      if (recordedIso) {
        const date = new Date(recordedIso);
        if (!isNaN(date.getTime())) {
          recorded = date.toLocaleDateString();
        } else {
          console.warn('Invalid recorded date:', recordedIso);
        }
      }
      
      // Get completion date from completedAt field
      const completedIso = match.completed_at || match.dateCompleted || match.completedAt;
      console.log('Date data:', {
        completed_at: match.completed_at,
        dateCompleted: match.dateCompleted,
        completedAt: match.completedAt,
        completedIso: completedIso
      });
      const dateCompleted = completedIso ? new Date(completedIso).toLocaleDateString() : '—';
      
      // Determine winner highlighting
      const chalIsWinner = match.winner === 'C';
      const defIsWinner = match.winner === 'D';
      
      const tr = document.createElement('tr');
      const ladderColumn = (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') ? 
        `<td class="hide-mobile">${window.Utils ? window.Utils.escapeHtml(orgLabel) : orgLabel}</td>` : '';
      
      tr.innerHTML = `
        ${ladderColumn}
        <td class="${chalIsWinner ? 'winner' : ''}">${window.Utils ? window.Utils.escapeHtml(chalName) : chalName}</td>
        <td class="${defIsWinner ? 'winner' : ''}">${window.Utils ? window.Utils.escapeHtml(defName) : defName}</td>
        <td>${scoreText}</td>
        <td>${dateCompleted}</td>
        <td class="hide-mobile">${recorded}</td>
        <td class="no-print">
          ${window.userRole !== 'guest' ? `<button class="button action" data-act="cancel" data-id="${match.id}" data-org="${window.Utils ? window.Utils.escapeHtml(orgLabel) : orgLabel}" aria-label="Cancel match">Cancel</button>` : ''}
        </td>
      `;
      tb.appendChild(tr);
    });

    // Add pagination controls if there are multiple pages
    if (totalPages > 1) {
      // Remove existing pagination if it exists
      const existingPagination = document.querySelector('#match-history-pagination');
      if (existingPagination) {
        existingPagination.remove();
      }
      
      // Create pagination container
      const pagination = document.createElement('div');
      pagination.id = 'match-history-pagination';
      pagination.className = 'pagination';
      
      // Page info
      const pageInfo = document.createElement('span');
      pageInfo.textContent = `Page ${page} of ${totalPages}`;
      pageInfo.className = 'page-info';
      pagination.appendChild(pageInfo);
      
      // Separator
      const separator = document.createElement('span');
      separator.textContent = '|';
      pagination.appendChild(separator);
      
      // Page numbers
      const startPage = Math.max(1, page - 2);
      const endPage = Math.min(totalPages, page + 2);
      
      for (let i = startPage; i <= endPage; i++) {
        const pageLink = document.createElement('a');
        pageLink.textContent = i;
        pageLink.href = '#';
        pageLink.className = i === page ? 'page-link active' : 'page-link';
        pageLink.addEventListener('click', (e) => {
          e.preventDefault();
          renderCompleted(i);
        });
        pagination.appendChild(pageLink);
      }
      
      // Insert pagination after the match history table
      const matchHistoryCard = tb.closest('.card');
      if (matchHistoryCard) {
        matchHistoryCard.appendChild(pagination);
      }
    } else {
      // Remove pagination if there's only one page
      const existingPagination = document.querySelector('#match-history-pagination');
      if (existingPagination) {
        existingPagination.remove();
      }
    }
  }

  async function renderMobileCards() {
    console.log('Rendering mobile cards...');
    // Implementation will be added
  }

  function closeLadderModal() {
    const modal = document.querySelector('#ladderModal');
    if (modal) {
      modal.style.display = 'none';
    }
  }

  function closePlayerModal() {
    const modal = document.querySelector('#playerModal');
    if (modal) {
      modal.style.display = 'none';
    }
  }

  // ---- Export UI functions to global scope ----
  // Check if user is in pending challenges
  async function checkUserInPendingChallenge(userId) {
    try {
      // Get all pending challenges for the current ladder
      const pendingChallenges = window.pending || [];
      
      // Check if user is in any pending challenge as challenger or defender
      const userInChallenge = pendingChallenges.some(challenge => 
        String(challenge.challenger_id) === String(userId) || 
        String(challenge.defender_id) === String(userId)
      );
      
      console.log('Checking pending challenges for user:', {
        userId,
        pendingChallenges: pendingChallenges.length,
        userInChallenge,
        challenges: pendingChallenges.map(c => ({
          id: c.id,
          challenger_id: c.challenger_id,
          defender_id: c.defender_id
        }))
      });
      
      return userInChallenge;
    } catch (error) {
      console.error('Error checking pending challenges:', error);
      return false;
    }
  }

  // Guest mode switching function
  function switchGuestMode(mode) {
    console.log('Switching guest mode to:', mode);
    
    const toggleChallenger = document.getElementById('toggle-challenger');
    const toggleDefender = document.getElementById('toggle-defender');
    
    if (mode === 'challenger') {
      // Set Challenger as active (green), Defender as inactive (gray)
      if (toggleChallenger) {
        toggleChallenger.style.color = '#10b981';
        toggleChallenger.style.fontWeight = '600';
      }
      if (toggleDefender) {
        toggleDefender.style.color = '#9ca3af';
        toggleDefender.style.fontWeight = 'normal';
      }
      
      // Set the current mode and re-render selects
      window.guestMode = 'challenger';
      renderSelects();
    } else if (mode === 'defender') {
      // Set Defender as active (green), Challenger as inactive (gray)
      if (toggleDefender) {
        toggleDefender.style.color = '#10b981';
        toggleDefender.style.fontWeight = '600';
      }
      if (toggleChallenger) {
        toggleChallenger.style.color = '#9ca3af';
        toggleChallenger.style.fontWeight = 'normal';
      }
      
      // Set the current mode and re-render selects
      window.guestMode = 'defender';
      renderSelects();
    }
  }

  // Guest role selection functions
  function showGuestRoleSelection() {
    const roleSelection = document.getElementById('guest-role-selection');
    const challengeSection = document.getElementById('challenge-section');
    const roleHeader = document.getElementById('challenge-role-header');
    
    if (roleSelection) {
      roleSelection.style.display = 'block';
    }
    if (challengeSection) {
      challengeSection.style.display = 'none';
    }
    if (roleHeader) {
      roleHeader.style.display = 'none';
    }
  }

  function hideGuestRoleSelection() {
    const roleSelection = document.getElementById('guest-role-selection');
    if (roleSelection) {
      roleSelection.style.display = 'none';
    }
  }

  function showGuestChallengeSection(mode) {
    const challengeSection = document.getElementById('challenge-section');
    const roleHeader = document.getElementById('challenge-role-header');
    const roleTitle = document.getElementById('challenge-role-title');
    
    if (challengeSection) {
      challengeSection.style.display = 'block';
    }
    
    if (roleHeader) {
      roleHeader.style.display = 'block';
    }
    
    if (mode === 'challenger') {
      if (roleTitle) roleTitle.textContent = 'Creating Challenge as Challenger';
    } else if (mode === 'defender') {
      if (roleTitle) roleTitle.textContent = 'Creating Challenge as Defender';
    }
    
    // Re-render selects for the selected mode
    renderSelects();
  }

  function setupGuestRoleSelection() {
    // Challenger card click
    const challengerCard = document.getElementById('challenger-card');
    const selectChallengerBtn = document.getElementById('select-challenger');
    
    if (challengerCard) {
      challengerCard.addEventListener('click', () => {
        window.guestMode = 'challenger';
        hideGuestRoleSelection();
        showGuestChallengeSection('challenger');
      });
    }
    
    if (selectChallengerBtn) {
      selectChallengerBtn.addEventListener('click', () => {
        window.guestMode = 'challenger';
        hideGuestRoleSelection();
        showGuestChallengeSection('challenger');
      });
    }

    // Defender card click
    const defenderCard = document.getElementById('defender-card');
    const selectDefenderBtn = document.getElementById('select-defender');
    
    if (defenderCard) {
      defenderCard.addEventListener('click', () => {
        window.guestMode = 'defender';
        hideGuestRoleSelection();
        showGuestChallengeSection('defender');
      });
    }
    
    if (selectDefenderBtn) {
      selectDefenderBtn.addEventListener('click', () => {
        window.guestMode = 'defender';
        hideGuestRoleSelection();
        showGuestChallengeSection('defender');
      });
    }

    // Change role button
    const changeRoleBtn = document.getElementById('change-role-btn');
    if (changeRoleBtn) {
      changeRoleBtn.addEventListener('click', () => {
        showGuestRoleSelection();
      });
    }

    // Add hover effects to role cards (now handled by CSS)
    const roleCards = document.querySelectorAll('.role-card');
    roleCards.forEach(card => {
      // Hover effects are now handled by CSS
      // No need for JavaScript hover effects
    });
  }

  // Player mode switching function (similar to guest mode)
  function switchPlayerMode(mode) {
    console.log('Switching player mode to:', mode);
    
    const toggleChallenger = document.getElementById('toggle-challenger');
    const toggleDefender = document.getElementById('toggle-defender');
    
    if (mode === 'challenger') {
      // Set Challenger as active (green), Defender as inactive (gray)
      if (toggleChallenger) {
        toggleChallenger.style.color = '#10b981';
        toggleChallenger.style.fontWeight = '600';
      }
      if (toggleDefender) {
        toggleDefender.style.color = '#9ca3af';
        toggleDefender.style.fontWeight = 'normal';
      }
      
      // Set the current mode and re-render selects
      window.playerMode = 'challenger';
      renderSelects();
    } else if (mode === 'defender') {
      // Set Defender as active (green), Challenger as inactive (gray)
      if (toggleDefender) {
        toggleDefender.style.color = '#10b981';
        toggleDefender.style.fontWeight = '600';
      }
      if (toggleChallenger) {
        toggleChallenger.style.color = '#9ca3af';
        toggleChallenger.style.fontWeight = 'normal';
      }
      
      // Set the current mode and re-render selects
      window.playerMode = 'defender';
      renderSelects();
    }
  }

  window.UI = {
    renderLadderManagement,
    showLadderModal,
    saveLadder,
    deleteLadderConfirm,
    showPlayerModal,
    savePlayer,
    deletePlayerConfirm,
    cancelMatchConfirm,
    closeLadderModal,
    closePlayerModal,
    renderPlayerManagement,
    renderBoard,
    renderSelects,
    updateDefenderOptions,
    showRank1Message,
    startOverRankings,
    renderPending,
    renderCompleted,
    renderMobileCards,
    switchGuestMode,
    switchPlayerMode,
    checkUserInPendingChallenge,
    // Guest role selection functions
    showGuestRoleSelection,
    hideGuestRoleSelection,
    showGuestChallengeSection,
    setupGuestRoleSelection,
    // Challenge logic helper functions
    getPlayersInPendingChallenges,
    getRankedForOrg,
    getBottomTwo,
    eligibleDefenders,
    getPlayersForLadder,
    // Live Leaderboard Card functionality
    updateLiveLeaderboardCard,
    renderLeaderboardPage,
    setupPaginationControls,
    updatePaginationInfo
  };

  // Live Leaderboard Card functionality
  let currentPage = 1;
  let totalPages = 1;
  let allPlayers = [];

  function updateLiveLeaderboardCard(players, matches) {
    console.log('updateLiveLeaderboardCard called with:', { players: players?.length, matches: matches?.length });
    
    // Only update if live leaderboard card exists (for players/guests only)
    const playerCountEl = document.getElementById('leaderboard-player-count');
    const matchCountEl = document.getElementById('leaderboard-match-count');
    const previewListEl = document.getElementById('leaderboard-preview-list');
    
    // If elements don't exist (admin users), skip the update
    if (!playerCountEl || !matchCountEl || !previewListEl) {
      console.log('Live leaderboard card not found - skipping update (admin user)');
      return;
    }
    
    // Store all players for pagination
    allPlayers = players || [];
    totalPages = Math.ceil(allPlayers.length / 4); // 4 players per page
    currentPage = 1;
    
    if (playerCountEl) {
      playerCountEl.textContent = players ? players.length : 0;
    }
    
    if (matchCountEl) {
      matchCountEl.textContent = matches ? matches.length : 0;
    }
    
    if (previewListEl && players) {
      console.log('About to call renderLeaderboardPage and setupPaginationControls');
      renderLeaderboardPage();
      console.log('About to call setupPaginationControls');
      setupPaginationControls();
      console.log('setupPaginationControls called');
    }
  }

  // Render current page of leaderboard
  function renderLeaderboardPage() {
    console.log('renderLeaderboardPage called');
    const previewListEl = document.getElementById('leaderboard-preview-list');
    const paginationEl = document.getElementById('live-leaderboard-pagination');
    
    console.log('previewListEl found:', !!previewListEl);
    if (!previewListEl) return;
    
    // Sort players by rank (challenge-based ranking) - matching table system logic
    console.log('allPlayers length:', allPlayers?.length);
    const sortedPlayers = allPlayers
      .filter(p => p.status === 'active')
      .sort((a, b) => {
        const aRank = parseInt(a.rank);
        const bRank = parseInt(b.rank);
        
        // If both have valid ranks, sort by rank (lower rank number = higher position)
        if (!isNaN(aRank) && !isNaN(bRank)) {
          return aRank - bRank;
        }
        
        // If only one has a valid rank, ranked player comes first
        if (!isNaN(aRank) && isNaN(bRank)) {
          return -1;
        }
        if (isNaN(aRank) && !isNaN(bRank)) {
          return 1;
        }
        
        // If neither has a valid rank, sort by name (alphabetical)
        return (a.name || '').localeCompare(b.name || '');
      });
    
    if (sortedPlayers.length === 0) {
      previewListEl.innerHTML = '<div style="text-align: center; color: var(--app-gray-500); padding: 20px;">No active players</div>';
      if (paginationEl) paginationEl.style.display = 'none';
      return;
    }
    
    // Get players for current page (4 per page)
    const startIndex = (currentPage - 1) * 4;
    const endIndex = startIndex + 4;
    const pagePlayers = sortedPlayers.slice(startIndex, endIndex);
    
    // Render players
    previewListEl.innerHTML = pagePlayers.map((player, index) => {
      const globalIndex = startIndex + index;
      const displayRank = player.rank || '—'; // Show actual rank or dash for unranked
      
      // Debug: Log player data to see what's available
      console.log('Player data for matches calculation:', {
        name: player.name,
        matches: player.matches,
        wins_m: player.wins_m,
        losses_m: player.losses_m,
        forfeits: player.forfeits
      });
      
      return `
        <div class="leaderboard-preview-item ${globalIndex === 0 ? 'top' : ''}">
          <div class="leaderboard-preview-rank">${displayRank}</div>
          <div class="leaderboard-preview-name">${player.name || 'Unknown Player'}</div>
          <div class="leaderboard-preview-ladder">${player.ladder_name || 'Main Ladder'}</div>
          <div class="leaderboard-preview-wins">${player.wins_m || 0} <span class="stat-label">wins</span></div>
          <div class="leaderboard-preview-losses">${player.losses_m || 0} <span class="stat-label">losses</span></div>
          <div class="leaderboard-preview-forfeits">${player.forfeits || 0} <span class="stat-label">forfeits</span></div>
          <div class="leaderboard-preview-points">${player.points || 0} <span class="stat-label">points</span></div>
          <div class="leaderboard-preview-matches">${player.matches || 0} <span class="stat-label">matches</span></div>
        </div>
      `;
    }).join('');
    
    // Show/hide pagination based on user type and total pages
    const isPlayerOrGuest = document.body.classList.contains('player-mode') || document.body.classList.contains('guest-mode');
    const leaderboardSection = document.getElementById('leaderboard-section');
    const isTableViewActive = leaderboardSection && leaderboardSection.classList.contains('table-view-active');
    
    console.log('Pagination check:', { isPlayerOrGuest, totalPages, allPlayersLength: allPlayers.length, isTableViewActive });
    
    if (paginationEl) {
      // Show pagination for all users when there are multiple pages, but hide for players/guests when in table view
      if (totalPages > 1) {
        if (isPlayerOrGuest && isTableViewActive) {
          // Hide card pagination when players/guests are in table view
          console.log('Hiding card pagination for players/guests in table view');
          paginationEl.style.display = 'none';
        } else {
          // Show pagination for admins always, or for players/guests when in card view
          console.log('Showing card pagination');
          paginationEl.style.display = 'flex';
          updatePaginationInfo();
        }
      } else {
        console.log('Hiding pagination - only 1 page needed');
        paginationEl.style.display = 'none';
      }
    }
  }

  // Setup pagination controls
  function setupPaginationControls() {
    const prevBtn = document.getElementById('prev-page-btn');
    const nextBtn = document.getElementById('next-page-btn');
    const paginationEl = document.getElementById('live-leaderboard-pagination');
    
    console.log('Setting up pagination controls:', { prevBtn, nextBtn, paginationEl });
    console.log('Pagination element HTML:', paginationEl?.innerHTML);
    console.log('All buttons in pagination:', paginationEl?.querySelectorAll('button'));
    
    if (prevBtn) {
      prevBtn.onclick = () => {
        if (currentPage > 1) {
          currentPage--;
          renderLeaderboardPage();
          updatePaginationInfo();
        }
      };
    }
    
    if (nextBtn) {
      nextBtn.onclick = () => {
        if (currentPage < totalPages) {
          currentPage++;
          renderLeaderboardPage();
          updatePaginationInfo();
        }
      };
    }
  }

  // Update pagination info and button states
  function updatePaginationInfo() {
    const prevBtn = document.getElementById('prev-page-btn');
    const nextBtn = document.getElementById('next-page-btn');
    const infoEl = document.getElementById('pagination-info');
    
    if (prevBtn) {
      prevBtn.disabled = currentPage <= 1;
    }
    
    if (nextBtn) {
      nextBtn.disabled = currentPage >= totalPages;
    }
    
    if (infoEl) {
      infoEl.textContent = `Page ${currentPage} of ${totalPages}`;
    }
  }


})();
