/**
 * Admin Dashboard JavaScript
 * Admin-specific functionality for the BilliardBoard system
 */

// Pass user permissions to JavaScript (set by PHP)
// window.userPermissions, window.userRole, etc. are set in admin.php

// Set player mode for JavaScript logic
// window.isPlayerMode, window.playerMode, window.playerId are set in admin.php

// Set guest user to Pool Players Demo automatically
// Guest mode class is set in admin.php

// Set player-mode class on body for logged-in players
// Player mode class is set in admin.php

// Welcome Zone specific functionality
document.addEventListener('DOMContentLoaded', function() {
  // Hide challenge section for Welcome Zone players
  if (window.userRole === 'player' && window.userLadderSlug === 'welcome-zone') {
    const challengeSection = document.querySelector('#challenge-toggle')?.closest('.card');
    if (challengeSection) {
      challengeSection.style.display = 'none';
    }
    
    const pendingSection = document.querySelector('#pendingChallenges-toggle')?.closest('.card');
    if (pendingSection) {
      pendingSection.style.display = 'none';
    }
    
    const matchHistorySection = document.querySelector('#matchHistory-toggle')?.closest('.card');
    if (matchHistorySection) {
      matchHistorySection.style.display = 'none';
    }
    
    // Hide leaderboard section for Welcome Zone players
    const leaderboardSection = document.querySelector('#leaderboard-toggle')?.closest('.card');
    if (leaderboardSection) {
      leaderboardSection.style.display = 'none';
    }
    
    // Change Player Management title
    const playerManagementToggle = document.querySelector('#playerManagement-toggle');
    if (playerManagementToggle) {
      playerManagementToggle.innerHTML = 'Welcome New Pool Players <span class="dropdown-arrow" aria-hidden="true"></span>';
    }
    
    // Change Ladder Management title
    const ladderManagementToggle = document.querySelector('#ladderManagement-toggle');
    if (ladderManagementToggle) {
      ladderManagementToggle.innerHTML = 'Join a Challenge Ladder <span class="dropdown-arrow" aria-hidden="true"></span>';
    }
    
    // Ensure Welcome Zone players see all ladders in ladder management
    // Set currentOrg to show all ladders
    window.currentOrg = '__ALL__';
    
    // Auto-open the ladder management section for Welcome Zone players
    const ladderManagementSection = document.querySelector('#ladderManagement-section');
    if (ladderManagementSection) {
      ladderManagementSection.style.display = 'block';
      if (ladderManagementToggle) {
        ladderManagementToggle.setAttribute('aria-expanded', 'true');
        const arrow = ladderManagementToggle.querySelector('.dropdown-arrow');
        if (arrow) {
          arrow.style.transform = 'rotate(180deg)';
        }
      }
    }
    
    // Force render the ladder management section to show all ladders
    setTimeout(() => {
      console.log('Welcome Zone: Forcing ladder management render with currentOrg:', window.currentOrg);
      
      // Force set currentOrg again to ensure it's correct
      window.currentOrg = '__ALL__';
      
      if (window.UI && window.UI.renderLadderManagement) {
        window.UI.renderLadderManagement();
      } else if (window.renderLadderManagement) {
        window.renderLadderManagement();
      } else {
        // Fallback: directly render all ladders
        renderAllLaddersDirectly();
      }
    }, 100);
    
    // Function to directly render all ladders for Welcome Zone players
    function renderAllLaddersDirectly() {
      const tbody = document.querySelector('#laddersBody');
      if (!tbody) return;
      
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--gray-600)">Loading all ladders...</td></tr>';
      
      // Fetch all ladders directly
      fetch('api/endpoints/ladders.php')
        .then(response => response.json())
        .then(data => {
          if (data.ladders && data.ladders.length > 0) {
            tbody.innerHTML = '';
            data.ladders.forEach(ladder => {
              const tr = document.createElement('tr');
              tr.innerHTML = `
                <td class="ladder-name-data">${ladder.name}</td>
                <td>${ladder.contact || ''}</td>
                <td>${ladder.email || ''}</td>
                <td>${ladder.phone || ''}</td>
                <td>${ladder.description || ''}</td>
                <td><span style="color:var(--success)">${ladder.status || 'active'}</span></td>
                <td>
                  <button class="button action" onclick="alert('Contact ${ladder.contact || ladder.email || 'the manager'} to join this ladder!')">Join</button>
                </td>
              `;
              tbody.appendChild(tr);
            });
          } else {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--gray-600)">No ladders available.</td></tr>';
          }
        })
        .catch(error => {
          console.error('Error loading ladders:', error);
          tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--gray-600)">Error loading ladders.</td></tr>';
        });
    }
    
    // Hide edit and delete buttons for Welcome Zone players
    function hideAdminButtons() {
      // Hide edit and delete buttons in ladder management
      const ladderEditButtons = document.querySelectorAll('#laddersBody button[data-action="edit"]');
      const ladderDeleteButtons = document.querySelectorAll('#laddersBody button[data-action="delete"]');
      ladderEditButtons.forEach(btn => btn.style.display = 'none');
      ladderDeleteButtons.forEach(btn => btn.style.display = 'none');
      
      // Hide edit and delete buttons in player management
      const playerEditButtons = document.querySelectorAll('#playersBody button[data-action="edit"]');
      const playerDeleteButtons = document.querySelectorAll('#playersBody button[data-action="delete"]');
      playerEditButtons.forEach(btn => btn.style.display = 'none');
      playerDeleteButtons.forEach(btn => btn.style.display = 'none');
      
      // Also hide any "Add Ladder" button
      const addLadderBtn = document.querySelector('#addLadderBtn');
      if (addLadderBtn) {
        addLadderBtn.style.display = 'none';
      }
    }
    
    // Run immediately and set up observer
    hideAdminButtons();
    
    // Set up MutationObserver to watch for dynamically added buttons
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === 1) { // Element node
              // Check if the added node contains buttons we need to hide
              const editButtons = node.querySelectorAll ? node.querySelectorAll('button[data-action="edit"]') : [];
              const deleteButtons = node.querySelectorAll ? node.querySelectorAll('button[data-action="delete"]') : [];
              
              editButtons.forEach(btn => btn.style.display = 'none');
              deleteButtons.forEach(btn => btn.style.display = 'none');
              
              // Also check if the node itself is a button
              if (node.matches && node.matches('button[data-action="edit"], button[data-action="delete"]')) {
                node.style.display = 'none';
              }
            }
          });
        }
      });
    });
    
    // Start observing
    const laddersBody = document.querySelector('#laddersBody');
    const playersBody = document.querySelector('#playersBody');
    if (laddersBody) observer.observe(laddersBody, { childList: true, subtree: true });
    if (playersBody) observer.observe(playersBody, { childList: true, subtree: true });
    
    // Also run periodically to catch any missed buttons
    setInterval(hideAdminButtons, 1000);
  }
});

// Auto-open Leaderboard section for players
document.addEventListener('DOMContentLoaded', function() {
  if (window.userRole === 'player') {
    const leaderboardToggle = document.getElementById('leaderboard-toggle');
    const leaderboardSection = document.getElementById('leaderboard-section');
    const leaderboardArrow = leaderboardToggle?.querySelector('.dropdown-arrow');
    
    if (leaderboardToggle && leaderboardSection) {
      // Set aria-expanded to true
      leaderboardToggle.setAttribute('aria-expanded', 'true');
      
      // Rotate the dropdown arrow to show expanded state
      if (leaderboardArrow) {
        leaderboardArrow.style.transform = 'rotate(180deg)';
      }
    }
  }
});

// Auto-open Leaderboard section for guests
document.addEventListener('DOMContentLoaded', function() {
  if (window.userRole === 'guest') {
    const leaderboardToggle = document.getElementById('leaderboard-toggle');
    const leaderboardSection = document.getElementById('leaderboard-section');
    const leaderboardArrow = leaderboardToggle?.querySelector('.dropdown-arrow');
    
    if (leaderboardToggle && leaderboardSection) {
      // Set aria-expanded to true
      leaderboardToggle.setAttribute('aria-expanded', 'true');
      
      // Rotate the dropdown arrow to show expanded state
      if (leaderboardArrow) {
        leaderboardArrow.style.transform = 'rotate(180deg)';
      }
    }
  }
});

// Force refresh pending challenges after challenge creation
document.addEventListener('DOMContentLoaded', function() {
  // Override challenge creation to ensure UI refreshes
  const createChallengeBtn = document.getElementById('createChallengeBtn');
  if (createChallengeBtn) {
    createChallengeBtn.addEventListener('click', async function() {
       // Wait for challenge creation to complete, then force refresh
       setTimeout(async () => {
         // Force reload all data
         if (window.BilliardBoard && window.BilliardBoard.fetchState) {
           await window.BilliardBoard.fetchState();
         }
         
         // Force refresh pending challenges
         if (window.UI && window.UI.renderPending) {
           await window.UI.renderPending();
         }
         
         // Also try refreshing all UI
         if (window.BilliardBoard && window.BilliardBoard.renderAll) {
           await window.BilliardBoard.renderAll();
         }
         
         // Alternative: Try manually clicking the pending challenges section to refresh it
         const pendingToggle = document.getElementById('pendingChallenges-toggle');
         if (pendingToggle) {
           pendingToggle.click();
           setTimeout(() => {
             pendingToggle.click(); // Toggle back
           }, 100);
         }
       }, 2000);
    });
  }
});

// Anti-freeze protection
window.addEventListener('error', function(e) {
  console.error('JavaScript error caught:', e.error);
  // Don't let errors freeze the page
});

// Override the init function to handle API failures gracefully
document.addEventListener('DOMContentLoaded', function() {
  // Wait a bit for the main script to load
  setTimeout(function() {
    if (typeof window.EBL_BLOCK_INIT === 'undefined') {
      // If the main init hasn't run yet, run our safe version
      safeInit();
    }
  }, 2000);
});

async function safeInit() {
  try {
    console.log('Running safe initialization...');
    
    // Test API connectivity first
    const response = await fetch('api/endpoints/players.php?ladder=all', {
      method: 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' }
    });
    
    if (response.ok) {
      console.log('API is working, running normal init');
      // API is working, let the normal init run
      if (typeof init === 'function') {
        init();
      }
    } else {
      console.log('API failed with status:', response.status);
      showApiError(response.status);
    }
  } catch (error) {
    console.log('API test failed:', error.message);
    showApiError('connection');
  }
}

function showApiError(status) {
  // Show a user-friendly error message
  const errorDiv = document.createElement('div');
  errorDiv.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #f8d7da;
    color: #721c24;
    padding: 15px;
    border: 1px solid #f5c6cb;
    border-radius: 4px;
    z-index: 10000;
    max-width: 300px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  `;
  
  let message = 'API connection failed. ';
  if (status === 401) {
    message += 'Authentication required. Please check server configuration.';
  } else if (status === 'connection') {
    message += 'Cannot connect to server.';
  } else {
    message += `Server error (${status}).`;
  }
  
  errorDiv.innerHTML = `
    <strong>⚠️ Admin Panel Issue</strong><br>
    ${message}<br>
    <button onclick="this.parentElement.remove()" style="margin-top: 10px; padding: 5px 10px; background: #dc3545; color: white; border: none; border-radius: 3px; cursor: pointer;">Dismiss</button>
  `;
  
  document.body.appendChild(errorDiv);
  
  // Auto-remove after 10 seconds
  setTimeout(() => {
    if (errorDiv.parentElement) {
      errorDiv.remove();
    }
  }, 10000);
}

// Logout functionality
document.addEventListener('DOMContentLoaded', function() {
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async function() {
      try {
        // Simple logout - just redirect
        window.location.href = 'logout.php';
      } catch (error) {
        console.error('Logout error:', error);
        window.location.href = 'logout.php';
      }
    });
  }
  
  // Mobile logout button handler
  const mobileLogoutBtn = document.getElementById('mobileLogout');
  if (mobileLogoutBtn) {
    mobileLogoutBtn.addEventListener('click', async function() {
      try {
        // Simple logout - just redirect
        window.location.href = 'logout.php';
      } catch (error) {
        console.error('Logout error:', error);
        window.location.href = 'logout.php';
      }
    });
  }
});

// JavaScript error handling
window.addEventListener('error', function(e) {
  // Handle JavaScript errors silently in production
});

// Initialize ladder management buttons
setTimeout(function() {
  const addBtn = document.querySelector('#addLadderBtn');
  const refreshBtn = document.querySelector('#refreshLaddersBtn');
  
  // Buttons are initialized by main-complete.js
}, 3000);

// Points Modal Functions
function openPointsModal() {
  document.getElementById('pointsModal').style.display = 'block';
}

function closePointsModal() {
  document.getElementById('pointsModal').style.display = 'none';
}

// Player Management Info Modal Functions
function openPlayerMgmtInfoModal() {
  document.getElementById('playerMgmtInfoModal').style.display = 'block';
}

function closePlayerMgmtInfoModal() {
  document.getElementById('playerMgmtInfoModal').style.display = 'none';
}

// Demo Help Modal Functions
function openDemoHelpModal() {
  document.getElementById('demoHelpModal').style.display = 'block';
}

function closeDemoHelpModal() {
  document.getElementById('demoHelpModal').style.display = 'none';
}

// Close modals when clicking outside of them
window.onclick = function(event) {
  const pointsModal = document.getElementById('pointsModal');
  const playerMgmtModal = document.getElementById('playerMgmtInfoModal');
  const demoHelpModal = document.getElementById('demoHelpModal');
  
  if (event.target == pointsModal) {
    pointsModal.style.display = 'none';
  }
  if (event.target == playerMgmtModal) {
    playerMgmtModal.style.display = 'none';
  }
  if (event.target == demoHelpModal) {
    demoHelpModal.style.display = 'none';
  }
}

// Close modals with Escape key
document.addEventListener('keydown', function(event) {
  if (event.key === 'Escape') {
    closePointsModal();
    closePlayerMgmtInfoModal();
    closeDemoHelpModal();
  }
});

// Keyboard navigation for section headers
document.addEventListener('keydown', function(event) {
  // Handle Enter and Space key presses on section headers
  if (event.key === 'Enter' || event.key === ' ') {
    const target = event.target;
    if (target.classList.contains('section-header') && target.getAttribute('role') === 'button') {
      event.preventDefault();
      target.click();
    }
  }
});

// Update aria-expanded when sections are toggled
function updateAriaExpanded(sectionId, isExpanded) {
  const toggle = document.querySelector(`[aria-controls="${sectionId}"]`);
  if (toggle) {
    toggle.setAttribute('aria-expanded', isExpanded.toString());
  }
}


// Loading state management functions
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
