<?php
// Configure secure session cookies BEFORE starting session
ini_set('session.cookie_httponly', 1);        // Prevent XSS access to cookies
ini_set('session.cookie_secure', 1);           // Only send over HTTPS
ini_set('session.cookie_samesite', 'Strict');  // Prevent CSRF attacks

// Start session and check authentication
session_start();

// Check if user is logged in
if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
    // Redirect to login page
    header('Location: login.php');
    exit;
}

// User is authenticated, continue with page
$user_name = $_SESSION['user_name'] ?? 'User';
$user_email = $_SESSION['user_email'] ?? '';
$ladder_name = $_SESSION['ladder_name'] ?? '';
$user_role = $_SESSION['user_role'] ?? 'player';
$user_ladder_id = $_SESSION['ladder_id'] ?? null;

// Role-based permission functions
function getUserPermissions($user_role, $user_ladder_id) {
    $permissions = [
        'can_view_all_ladders' => false,
        'can_manage_players' => false,
        'can_delete_players' => false,
        'can_export_data' => false,
        'can_import_data' => false,
        'can_reset_data' => false,
        'can_access_tools' => false,
        'allowed_ladders' => [],
        'is_guest' => false,
        'is_admin' => false,
        'is_player' => false
    ];
    
    switch ($user_role) {
        case 'admin':
            $permissions['can_view_all_ladders'] = true;
            $permissions['can_manage_players'] = true;
            $permissions['can_delete_players'] = true;
            $permissions['can_export_data'] = true;
            $permissions['can_import_data'] = true;
            $permissions['can_reset_data'] = true;
            $permissions['can_access_tools'] = true;
            $permissions['allowed_ladders'] = ['all']; // All ladders
            $permissions['is_admin'] = true;
            break;
            
        case 'player':
            // Players have limited permissions - can only view their own ladder
            $permissions['can_view_all_ladders'] = false; // Can only see their own ladder
            $permissions['can_manage_players'] = false; // Cannot manage other players
            $permissions['can_delete_players'] = false; // Cannot delete players
            $permissions['can_export_data'] = false; // Cannot export data
            $permissions['can_import_data'] = false; // Cannot import data
            $permissions['can_reset_data'] = false; // Cannot reset data
            $permissions['can_access_tools'] = false; // Cannot access admin tools
            $permissions['allowed_ladders'] = [$user_ladder_id]; // Only their own ladder
            $permissions['is_player'] = true;
            break;
            
        case 'guest':
            $permissions['can_view_all_ladders'] = true; // Same as admin
            $permissions['can_manage_players'] = true; // Same as admin
            $permissions['can_delete_players'] = true; // Same as admin
            $permissions['can_export_data'] = true; // Same as admin
            $permissions['can_import_data'] = true; // Same as admin
            $permissions['can_reset_data'] = true; // Same as admin
            $permissions['can_access_tools'] = true; // Same as admin
            $permissions['allowed_ladders'] = ['all']; // Same as admin
            $permissions['is_guest'] = true;
            break;
    }
    
    return $permissions;
}

// Get user permissions
$permissions = getUserPermissions($user_role, $user_ladder_id);
?>
<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>BilliardBoard - <?php echo $user_role === 'guest' ? 'Demo' : ucfirst($user_role); ?> Dashboard</title>
  <!-- Updated: 2025-01-17 - Reverted to simple leaderboard card -->
<link rel="stylesheet" href="css/app.css">
<!-- Inline CSS moved to css/app.css -->
</head>
<body>
  <!-- Skip to main content link for keyboard navigation -->
  <a href="#main-content" class="skip-link">Skip to main content</a>
  
  <div id="ebl-root">
  <header>

  <div class="powered-by-header">
    <span class="user-welcome">Welcome, <?php echo htmlspecialchars($user_name); ?></span>
    <span class="user-role-badge role-<?php echo $user_role; ?>"><?php echo ucfirst($user_role); ?></span>
    <span class="powered-by">Powered by BilliardBoard</span>
  </div>

  <div class="org-row">
    <?php if ($user_role === 'guest'): ?>
    <div class="demo-banner">
      <div class="demo-info">
        <strong>Pool Players Demo</strong> <span class="demo-description">- Experience the full 8-ball challenge ladder system with sample data</span>
        <!-- Updated 2025-01-22 -->
      </div>
      <button class="demo-help-btn" onclick="openDemoHelpModal()" title="Learn about demo features">?</button>
    </div>
    <?php elseif ($user_role === 'player'): ?>
    <div class="ladder-info">
      <strong><?php echo htmlspecialchars($ladder_name); ?></strong>
    </div>
    <?php else: ?>
    <div class="dropdown org-dropdown">
      <button class="button dropdown-toggle" id="orgDropdownToggle" aria-label="Select ladder to view or manage" aria-expanded="false">
        <span id="orgDropdownText">All Ladders</span> <span class="dropdown-arrow">▼</span>
      </button>
      <div class="dropdown-menu" id="orgDropdownMenu">
        <!-- Options will be populated by JavaScript -->
      </div>
    </div>
    <?php endif; ?>
  </div>
  
  <div class="title-row"> 
<h1>8-Ball Challenge Ladder</h1>
    
    <!-- Desktop header actions -->
    <div class="header-actions">
      <button id="openHelp" class="button action help-btn" aria-label="Open help and support">
        Help
      </button>
      <button id="openProfile" class="button action profile-btn" aria-label="Open profile settings">
        Profile
      </button>
      <button id="openRules" class="button action rules-btn" aria-label="Open rules and regulations">
        Rules
      </button>
      <button id="logoutBtn" class="button action logout-btn" aria-label="Logout from admin panel">
        Logout
      </button>
    </div>
    
    <!-- Mobile hamburger menu -->
    <div class="hamburger-container">
      <button class="hamburger-menu" id="hamburgerToggle" aria-label="Toggle menu">
        <div class="hamburger-line"></div>
        <div class="hamburger-line"></div>
        <div class="hamburger-line"></div>
      </button>
      <div class="mobile-menu" id="mobileMenu">
        <button class="mobile-menu-item" id="mobileHelp" aria-label="Open help and support">
          Help
        </button>
        <button class="mobile-menu-item" id="mobileProfile" aria-label="Open profile settings">
          Profile
        </button>
        <button class="mobile-menu-item" id="mobileRules" aria-label="Open rules and regulations">
          Rules
        </button>
        <button class="mobile-menu-item logout-mobile" id="mobileLogout" aria-label="Logout from admin panel">
          Logout
        </button>
      </div>
    </div>
  
  </div>
</header>

  <div class="wrap">
    <div class="grid" id="main-content">
      <section class="card">
  <h2 id="leaderboard-toggle" 
      class="clickable section-header primary" 
      role="button"
      tabindex="0"
      aria-expanded="false"
      aria-controls="leaderboard-section"
      aria-label="Toggle leaderboard section">
    Leaderboard
          <span class="dropdown-arrow" 
                aria-hidden="true"></span>
        </h2>
        <div id="board">
          <div id="leaderboard-section">
            <div class="section-body">
            <div class="table-loading" id="leaderboard-loading">
              <div class="loading-spinner"></div>
              <span>Loading leaderboard...</span>
            </div>
            
            <!-- Live Leaderboard Card Style - Updated 2025-01-22 -->
            <div class="live-leaderboard-card">
              <div class="leaderboard-card-header">
                <div class="leaderboard-card-title">
                  Live Leaderboard
                </div>
                <div class="leaderboard-status">
                  <span class="status-dot"></span>
                  Live
                </div>
              </div>
              
              <div class="leaderboard-stats-grid">
                <div class="leaderboard-stat-card">
                  <div class="stat-card-number" id="leaderboard-player-count">0</div>
                  <div class="stat-card-label">Players</div>
                </div>
                <div class="leaderboard-stat-card">
                  <div class="stat-card-number" id="leaderboard-match-count">0</div>
                  <div class="stat-card-label">Matches</div>
                </div>
              </div>
              
              <div class="leaderboard-preview" id="leaderboard-preview-list">
                <!-- Dynamic content will be populated here -->
              </div>
              
              <!-- Simple pagination for players/guests -->
              <div class="leaderboard-pagination-row" id="live-leaderboard-pagination">
                <div class="pagination-left">
                  <button id="prev-page-btn" class="pagination-btn" disabled>
                    <span>←</span> Previous
                  </button>
                  <span class="pagination-info" id="pagination-info">Page 1 of 1</span>
                  <button id="next-page-btn" class="pagination-btn">
                    Next <span>→</span>
                  </button>
                </div>
              </div>
            </div>
            
            
            
            <div id="leaderboard-mobile-cards" class="mobile-card-view"></div>
            <div id="leaderboard-empty" class="empty-state">
              <div class="empty-state-icon">🏆</div>
              <div class="empty-state-title">No Players Yet</div>
              <div class="empty-state-message">
                The leaderboard is empty. Add some players to get started with your ladder!
              </div>
              <div class="empty-state-action">
                <button class="button action" onclick="document.getElementById('playerManagement-toggle').click()">
                  Manage Players
                </button>
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      <section class="card no-print">
  <h2 id="challenge-toggle" 
      class="clickable section-header secondary" 
      role="button"
      tabindex="0"
      aria-expanded="false"
      aria-controls="challenge-section"
      aria-label="Toggle create challenge section">
    Create a Challenge 
    <span class="dropdown-arrow" 
          aria-hidden="true"></span>
  </h2>
  <div class="section-body">
    <!-- Guest Player Role Selection -->
    <div id="guest-role-selection">
      <div class="guest-role-center">
        <h3>Create a Challenge</h3>
        <p>This section will demonstrate how the challenge system works. You can either choose to challenge someone or accept a challenge from someone else</p>
      </div>
      
      <div class="role-cards-container">
        <!-- Challenger Card -->
        <div id="challenger-card" class="live-leaderboard-card role-card">
          <h4>Challenge Someone</h4>
          <p>You initiate a challenge against another player</p>
          <button id="select-challenger" class="button action">Choose Challenger</button>
        </div>
        
        <!-- Defender Card -->
        <div id="defender-card" class="live-leaderboard-card role-card">
          <h4>Accept Challenge</h4>
          <p>You respond to someone challenging you</p>
          <button id="select-defender" class="button action">Choose Defender</button>
        </div>
      </div>
    </div>

    <!-- Original toggle for non-guest users -->
    <div id="guest-role-toggle">
      <span class="guest-role-text">Guest Player Role: </span>
      <span id="toggle-challenger" class="toggle-challenger">Challenger</span>
      <span class="toggle-separator">|</span>
      <span id="toggle-defender" class="toggle-defender">Defender</span>
    </div>

    <!-- Challenge Creation Interface -->
    <div id="challenge-section">
      <!-- Role Header for Guest Players -->
      <div id="challenge-role-header">
        <h3 id="challenge-role-title">Creating Challenge as Challenger</h3>
        <button id="change-role-btn">Change Role</button>
      </div>

      <!-- Challenge Form -->
      <div class="row">
        <label for="challengerSel" class="sr-only">Select Challenger</label>
        <select id="challengerSel" aria-label="Select challenger player"></select>
        <label for="defenderSel" class="sr-only">Select Defender</label>
        <select id="defenderSel" aria-label="Select defender player"></select>
        <button id="createChallengeBtn" class="button action" aria-label="Create challenge between selected players">Create</button>
        <span id="challengeMsg" class="muted" role="status" aria-live="polite"></span>
      </div>
    </div>
    
    <div id="challenge-mobile-cards" class="mobile-card-view"></div>
  </div>
</section>

      <section class="card">
        <h2 id="pendingChallenges-toggle" 
            class="clickable section-header tertiary" 
            role="button"
            tabindex="0"
            aria-expanded="false"
            aria-controls="pendingChallenges-section"
            aria-label="Toggle pending challenges section">
          Pending Challenges 
          <span class="dropdown-arrow" 
                aria-hidden="true"></span>
        </h2>
        <div id="pendingChallenges-section">
          <p class="helper-text muted">Manage pending challenges - set completion dates and record match results.</p>
          <div class="table-loading" id="pending-loading">
            <div class="loading-spinner"></div>
            <span>Loading pending challenges...</span>
          </div>
          <div class="table-responsive">
            <table class="table-enhanced">
              <thead>
                <tr>
                  <th class="hide-mobile">Ladder</th>
                  <th>Challenger</th>
                  <th>W</th>
                  <th>Defender</th>
                  <th>W</th>
                  <th>Created</th>
                  <th>Scheduled For</th>
                  <th>Match Played On</th>
                  <th class="no-print"></th>
                </tr>
              </thead>
            <tbody id="pendingBody"></tbody>
              </table>
          </div>
          <div id="pending-mobile-cards" class="mobile-card-view"></div>
          <div id="pending-empty" class="empty-state">
            <div class="empty-state-icon">⏳</div>
            <div class="empty-state-title">No Pending Challenges</div>
            <div class="empty-state-message">
              There are no pending challenges at the moment. Create a challenge to get started!
            </div>
            <div class="empty-state-action">
              <button class="button action" onclick="document.getElementById('challenge-toggle').click()">
                Create Challenge
              </button>
            </div>
          </div>
        </div>
      </section>


      <section class="card">
        <h2 id="matchHistory-toggle" 
            class="clickable section-header quaternary" 
            role="button"
            tabindex="0"
            aria-expanded="false"
            aria-controls="matchHistory-section"
            aria-label="Toggle match history section">
          Match History 
          <span class="dropdown-arrow" 
                aria-hidden="true"></span>
        </h2>
        <div id="matchHistory-section">
          <?php if ($user_role !== 'guest'): ?>
          <p class="helper-text muted">Most recent results appear first. Use <strong>Cancel</strong> to reverse a completed match and restore previous stats.</p>
          <?php endif; ?>
          <div class="table-loading" id="match-history-loading">
            <div class="loading-spinner"></div>
            <span>Loading match history...</span>
          </div>
          <div class="table-responsive">
            <table class="table-enhanced">
              <thead>
                <tr>
                  <th class="hide-mobile">Ladder</th>
                  <th>Challenger</th>
                  <th>Defender</th>
                  <th>Score</th>
                  <th>Date Completed</th>
                  <th>Recorded</th>
                  <th class="no-print"></th>
                </tr>
              </thead>
              <tbody id="completedBody"></tbody>
            </table>
          </div>
          <div id="completed-mobile-cards" class="mobile-card-view"></div>
          <div id="match-history-empty" class="empty-state">
            <div class="empty-state-icon">📊</div>
            <div class="empty-state-title">No Match History</div>
            <div class="empty-state-message">
              No matches have been completed yet. Create and complete some challenges to see match history here.
            </div>
            <div class="empty-state-action">
              <button class="button action" onclick="document.getElementById('challenge-toggle').click()">
                Create Challenge
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="card">
        <h2 id="ladderManagement-toggle" 
            class="clickable section-header admin" 
            role="button"
            tabindex="0"
            aria-expanded="false"
            aria-controls="ladderManagement-section"
            aria-label="Toggle ladder management section">
          Ladder Management 
          <span class="dropdown-arrow" 
                aria-hidden="true"></span>
        </h2>
        <div id="ladderManagement-section">
          <div class="section-body">
            <div class="ladder-mgmt-controls">
              <?php if ($user_role !== 'guest'): ?>
              <button id="addLadderBtn" class="button action">Add Ladder</button>
              <?php endif; ?>
            </div>
            
            <div id="ladderManagementTable" class="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Manager</th>
                    <th class="ladder-name-col">Ladder Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Notes</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="laddersBody">
                  <!-- Ladders will be populated by JavaScript -->
                </tbody>
              </table>
            </div>
            <div id="ladderManagement-mobile-cards" class="mobile-card-view"></div>
          </div>
        </div>
      </section>

      <?php if ($user_role !== 'guest'): ?>
      <section class="card">
        <h2 id="playerManagement-toggle" 
            class="clickable section-header admin" 
            role="button"
            tabindex="0"
            aria-expanded="false"
            aria-controls="playerManagement-section"
            aria-label="Toggle player management section">
          Player Management 
          <span class="dropdown-arrow" 
                aria-hidden="true"></span>
        </h2>
        <div id="playerManagement-section">
          <div class="section-body">
            <div class="player-mgmt-controls">
            </div>
            
            <div id="playerManagementTable" class="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Player Name</th>
                    <th class="ladder-col">Ladder</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Notes</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="playersBody">
                  <!-- Players will be populated by JavaScript -->
                </tbody>
              </table>
            </div>
            <div id="playerManagement-mobile-cards" class="mobile-card-view"></div>
          </div>
        </div>
      </section>
      <?php else: ?>
      <section class="card">
        <h2 class="section-header admin">
          Player Management 
          <span class="info-icon blue" onclick="openPlayerMgmtInfoModal()">ⓘ</span>
        </h2>
        <div class="section-body">
          <div class="guest-player-management">
            <div class="icon">👥</div>
            <h3>Player Management for Ladder Managers</h3>
            <p>
              Player Management is available to Ladder Managers who create and manage their own ladders. 
              As a guest player, you can experience the full ladder system in our demo environment.
            </p>
            <p class="highlight-text">
              Want to manage your own players? Start your own ladder and you'll have full player management capabilities!
            </p>
          </div>
        </div>
      </section>
      <?php endif; ?>

    </div>
  </div>

  <!-- Rules Modal (iframe loads external rules.html for file:// safety) -->
</div>
  </div>

  <!-- Ladder Management Modal -->
  <div id="ladderModal" class="modal-overlay" style="display: none;">
    <div class="modal-content">
      <div class="modal-header enhanced">
        <div class="modal-title-section">
          <h3 id="ladderModalTitle">Add New Ladder</h3>
          <p class="modal-subtitle">Create a new ladder for your pool players</p>
        </div>
        <button class="modal-close" id="ladderModalClose">&times;</button>
      </div>
      <div class="modal-body">
        <form id="ladderForm" class="enhanced-form">
          <div class="form-group enhanced">
            <label for="ladderName" class="form-label">
              <span class="label-icon">🏷️</span>
              Ladder Name
              <span class="required-indicator">*</span>
            </label>
            <input type="text" id="ladderName" name="ladder_name" required placeholder="Enter ladder name" class="form-input">
            <div class="form-help">Choose a descriptive name for your ladder</div>
          </div>
          
          <div class="form-group enhanced">
            <label for="ladderDescription" class="form-label">
              <span class="label-icon">📝</span>
              Notes
            </label>
            <textarea id="ladderDescription" name="description" rows="3" placeholder="Describe your ladder, rules, schedule, or any special requirements..." class="form-textarea"></textarea>
            <div class="form-help">Optional: Add details about rules, schedule, or special requirements</div>
          </div>

          <div class="form-group enhanced">
            <label for="ladderContact" class="form-label">
              <span class="label-icon">👤</span>
              Manager
            </label>
            <input type="text" id="ladderContact" name="contact" placeholder="Manager or organizer name" class="form-input">
            <div class="form-help">Name of the person managing this ladder</div>
          </div>
          
          <div class="form-group enhanced">
            <label for="ladderPhone" class="form-label">
              <span class="label-icon">📞</span>
              Phone Number
              <span class="required-indicator">*</span>
            </label>
            <input type="tel" id="ladderPhone" name="phone" placeholder="(555) 123-4567" required class="form-input">
            <div class="form-help">Contact phone number for ladder inquiries</div>
          </div>
          
          <div class="form-group enhanced">
            <label for="ladderEmail" class="form-label">
              <span class="label-icon">📧</span>
              Email Address
              <span class="required-indicator">*</span>
            </label>
            <input type="email" id="ladderEmail" name="email" placeholder="contact@example.com" required class="form-input">
            <div class="form-help">Contact email for ladder communications</div>
          </div>
          
          <div class="form-group enhanced">
            <label for="ladderStatus" class="form-label">
              <span class="label-icon">⚙️</span>
              Status
            </label>
            <select id="ladderStatus" name="status" class="form-select">
              <option value="active">🟢 Active</option>
              <option value="inactive">🔴 Inactive</option>
              <option value="suspended">🟡 Suspended</option>
            </select>
            <div class="form-help">Current status of the ladder</div>
          </div>
        </form>
      </div>
      <div class="modal-footer enhanced">
        <button type="button" class="button action cancel-btn" id="ladderModalCancel">
          Cancel
        </button>
        <button type="button" class="button action save-btn" id="ladderModalSave">
          Save Ladder
        </button>
      </div>
    </div>
  </div>


</div>


<!-- Load data first, then app logic -->
  <script>
    // Pass user permissions to JavaScript
    window.userPermissions = <?php echo json_encode($permissions); ?>;
    window.userRole = '<?php echo $user_role; ?>';
    window.userLadderId = <?php echo $user_ladder_id ?? 'null'; ?>;
    window.userLadderSlug = '<?php echo $_SESSION['ladder_slug'] ?? ''; ?>';
    
    // Set player mode for JavaScript logic
    window.isPlayerMode = <?php echo ($user_role === 'player') ? 'true' : 'false'; ?>;
    
    // Set player mode for regular players (similar to guest mode)
    <?php if ($user_role === 'player'): ?>
    window.playerMode = 'challenger'; // Default to challenger mode
    window.playerId = <?php echo $_SESSION['user_id']; ?>;
    <?php endif; ?>
    
    // Set guest user to Pool Players Demo automatically
    <?php if ($user_role === 'guest'): ?>
    window.userRole = 'guest';
    document.body.classList.add('guest-mode');
    <?php endif; ?>
    
    // Set player-mode class on body for logged-in players
    <?php if ($user_role === 'player'): ?>
    document.body.classList.add('player-mode');
    
    // Hide challenge section for Welcome Zone players
    <?php if ($ladder_name === 'Welcome Zone'): ?>
    document.addEventListener('DOMContentLoaded', function() {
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
    });
    <?php endif; ?>
    
    // Auto-open Leaderboard section for players
    document.addEventListener('DOMContentLoaded', function() {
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
    });
    <?php endif; ?>
    
    // Auto-open Leaderboard section for guests
    <?php if ($user_role === 'guest'): ?>
    document.addEventListener('DOMContentLoaded', function() {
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
    });
    <?php endif; ?>
    
    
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
    
    // Inline fallback so the dropdown always has data even if external data fails to load
  </script>
    <script src="js/api-complete.js"></script>
    <script src="js/validation-complete.js"></script>
    <script src="js/utils-complete.js"></script>
    <script src="js/ui-complete.js"></script>
    <script src="js/main-complete.js"></script>
    
    <!-- Anti-freeze protection -->
    <script>
      // Prevent page freeze by adding error handling to API calls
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
          const response = await fetch('/api/players.php?ladder=all', {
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
    </script>
<script>
// Server-side authentication is now handled by PHP at the top of this file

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

// Dropdown click handler moved to main-complete.js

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

// Live Leaderboard Card Integration

// Initialize leaderboard toggle (now handled in setupPaginationControls)
document.addEventListener('DOMContentLoaded', function() {
  // Toggle button is now handled in setupPaginationControls()
  
  // Override the existing renderBoard function to also update the live card
  console.log('Checking for window.UI.renderBoard:', window.UI, window.UI?.renderBoard);
  if (window.UI && window.UI.renderBoard) {
    console.log('Found renderBoard function, overriding...');
    const originalRenderBoard = window.UI.renderBoard;
    window.UI.renderBoard = async function(page = 1) {
      console.log('renderBoard called, updating live card...');
      console.log('Current org when renderBoard called:', window.currentOrg);
      
      // Call the original function
      await originalRenderBoard.call(this, page);
      
      // Update the live leaderboard card with current data
      try {
        // Get current players data
        let players = [];
        if (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') {
          const resp = await window.API.apiGet('endpoints/players.php?ladder=all');
          players = resp.players || [];
        } else {
          const resp = await window.API.apiGet(`endpoints/players.php?ladder=${window.currentOrg}`);
          players = resp.players || [];
        }
        
        // Get matches data for count
        let matches = [];
        try {
          console.log('Current org for matches:', window.currentOrg);
          if (window.currentOrg === 'All Ladders' || window.currentOrg === '__ALL__') {
            const matchesResp = await window.API.apiGet('endpoints/matches.php?ladder=all');
            console.log('Matches API response (all):', matchesResp);
            matches = matchesResp.matches || [];
          } else {
            console.log('Fetching matches for specific ladder:', window.currentOrg);
            const matchesResp = await window.API.apiGet(`endpoints/matches.php?ladder=${window.currentOrg}`);
            console.log('Matches API response (specific):', matchesResp);
            matches = matchesResp.matches || [];
          }
          console.log('Final matches array:', matches);
        } catch (error) {
          console.log('Could not load matches for live card:', error);
        }
        
        // Update the live leaderboard card using the function from ui-complete.js
        window.UI.updateLiveLeaderboardCard(players, matches);
      } catch (error) {
        console.log('Error updating live leaderboard card:', error);
      }
    };
  }
  
  // Clear cached players data when organization changes to prevent duplication
  const originalSetOrg = window.setOrg;
  if (originalSetOrg) {
    window.setOrg = function(org) {
      console.log('setOrg called with:', org);
      // Clear cached players data to prevent duplication
      window.players = null;
      originalSetOrg.call(this, org);
    };
  }

  // Clear cached players data when dropdown changes
  const orgDropdownMenu = document.querySelector('#orgDropdownMenu');
  if (orgDropdownMenu) {
    orgDropdownMenu.addEventListener('click', async (e) => {
      if (e.target.classList.contains('dropdown-item') && !e.target.classList.contains('disabled')) {
        console.log('Organization dropdown clicked:', e.target.textContent);
        // Clear cached players data to prevent duplication
        window.players = null;
      }
    });
  }
});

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
</script>

  <!-- Points Explanation Modal -->
  <div id="pointsModal" class="modal">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">Understanding Points</h3>
        <button class="close" onclick="closePointsModal()">&times;</button>
      </div>
      <div class="modal-body">
        <h4>What are Points?</h4>
        <p>Points reflect your performance in matches and help track your progress in the ladder system.</p>
        
        <div class="highlight-box">
          <strong>Important:</strong> Points are displayed for reference, but your actual ladder position is determined by your rank (1st, 2nd, 3rd, etc.).
        </div>
        
        <h4>How Points Work</h4>
        <ul>
          <li>Points are earned through match victories</li>
          <li>They help measure your skill level and performance</li>
          <li>Points are used in ranking calculations</li>
          <li>Higher points generally indicate better performance</li>
        </ul>
        
        <h4>Rank vs Points</h4>
        <p>Your <strong>rank</strong> (1st, 2nd, 3rd) determines your ladder position and who you can challenge. Your <strong>points</strong> reflect your performance level.</p>
        
        <h4>Example</h4>
        <p>If you have 150 points and rank 2nd, you're the second-best player in the ladder, regardless of your exact point total.</p>
      </div>
    </div>
  </div>

  <!-- Player Management Info Modal -->
  <div id="playerMgmtInfoModal" class="modal">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">Player Management</h3>
        <button class="close" onclick="closePlayerMgmtInfoModal()">&times;</button>
      </div>
      <div class="modal-body">
        <h4>What is Player Management?</h4>
        <p>Player Management allows Ladder Managers to add, edit, and manage players in their ladders. This includes importing players from CSV files, updating player information, and managing player roles.</p>
        
        <div class="highlight-box">
          <strong>For Ladder Managers:</strong> You can add players, import from CSV, edit player details, and manage player roles and status.
        </div>
        
        <h4>Guest Player Experience</h4>
        <p>As a guest player, you're experiencing the full ladder system in our demo environment. You can create challenges, play matches, and see how the ranking system works.</p>
        
        <h4>Want Full Control?</h4>
        <p>If you'd like to manage your own players and create your own ladder, you can register as a Ladder Manager. This gives you access to all player management features and the ability to create and customize your own ladder system.</p>
        
        <div class="highlight-box success">
          <strong>Ready to start your own ladder?</strong> Contact us to learn about becoming a Ladder Manager and creating your own billiard ladder system!
        </div>
      </div>
    </div>
  </div>

  <!-- Demo Help Modal -->
  <div id="demoHelpModal" class="modal">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">🎯 Demo Mode Guide</h3>
        <button class="close" onclick="closeDemoHelpModal()">&times;</button>
      </div>
      <div class="modal-body">
        <h4>Welcome to BilliardBoard Demo!</h4>
        <p>You're experiencing the full ladder system with sample data. Here's what you can explore:</p>
        
        <div class="highlight-box">
          <strong>🏆 Leaderboard:</strong> View player rankings and statistics
        </div>
        
        <div class="highlight-box">
          <strong>⚔️ Create Challenges:</strong> Set up matches between players (toggle between Challenger/Defender roles)
        </div>
        
        <div class="highlight-box">
          <strong>⏳ Pending Challenges:</strong> Manage scheduled matches and record results
        </div>
        
        <div class="highlight-box">
          <strong>📊 Match History:</strong> View completed matches and results
        </div>
        
        <h4>Demo Features</h4>
        <ul>
          <li>All data is sample data - no real players are affected</li>
          <li>You can create challenges and record match results</li>
          <li>See how the ranking system works in real-time</li>
          <li>Experience the full user interface</li>
        </ul>
        
        <div class="highlight-box success">
          <strong>Ready to start your own ladder?</strong> Contact us to learn about becoming a Ladder Manager and creating your own billiard ladder system!
        </div>
      </div>
    </div>
  </div>

  <script>
</script>
</body>
</html>
