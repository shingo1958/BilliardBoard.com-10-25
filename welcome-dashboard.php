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

// Force welcome role for this dashboard
$user_role = 'welcome';
$user_name = $_SESSION['user_name'] ?? 'User';
$user_email = $_SESSION['user_email'] ?? '';
$ladder_name = $_SESSION['ladder_name'] ?? 'Welcome Zone';
$user_ladder_id = $_SESSION['ladder_id'] ?? null;

// Welcome user permissions
$permissions = [
    'can_view_all_ladders' => true,
    'can_manage_players' => false,
    'can_delete_players' => false,
    'can_export_data' => false,
    'can_import_data' => false,
    'can_reset_data' => false,
    'can_access_tools' => false,
    'allowed_ladders' => ['all'],
    'is_welcome' => true
];
?>
<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>BilliardBoard - Welcome Dashboard</title>
  <link rel="stylesheet" href="css/app.css">
  <link rel="icon" type="image/x-icon" href="favicon.ico">
</head>
<body>
  <!-- Skip to main content link for keyboard navigation -->
  <a href="#main-content" class="skip-link">Skip to main content</a>
  
  <div id="ebl-root">
  <header>

  <div class="powered-by-header">
    <span class="user-welcome">Welcome, <?php echo htmlspecialchars($user_name); ?>!</span>
    <span class="user-role-badge role-welcome">Welcome</span>
    <span class="powered-by">Powered by BilliardBoard</span>
  </div>

  <div class="org-row">
    <div class="welcome-banner">
      <div>
        <div class="emoji">🎯</div>
        <div>
          <strong>Welcome to BilliardBoard!</strong>
          <p>You're in the Welcome Zone. Browse ladders and connect with other players.</p>
        </div>
      </div>
    </div>
  </div>
  
  <div class="title-row"> 
    <h1>Welcome Zone Dashboard</h1>
    
    <!-- Desktop header actions -->
    <div class="header-actions">
      <button id="logoutBtn" class="button action logout-btn" aria-label="Logout from welcome dashboard">
        Logout
      </button>
    </div>
  </div>
</header>

  <div class="wrap">
    <div class="grid" id="main-content">
      
      <!-- Ladder Management Section -->
      <section class="card">
        <h2 id="ladderManagement-toggle" 
            class="clickable section-header admin" 
            role="button"
            tabindex="0"
            aria-expanded="true"
            aria-controls="ladderManagement-section"
            aria-label="Toggle ladder management section">
          Join a Challenge Ladder
          <span class="dropdown-arrow" 
                aria-hidden="true"></span>
        </h2>
        <div id="ladderManagement-section">
          <div class="section-body">
            <div class="ladder-mgmt-controls">
              <!-- No add ladder button for welcome users -->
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

      <!-- Player Management Section -->
      <section class="card">
        <h2 id="playerManagement-toggle" 
            class="clickable section-header admin" 
            role="button"
            tabindex="0"
            aria-expanded="true"
            aria-controls="playerManagement-section"
            aria-label="Toggle player management section">
          Pool Players Waiting to Join
          <span class="dropdown-arrow" 
                aria-hidden="true"></span>
        </h2>
        <div id="playerManagement-section">
          <div class="section-body">
            <div class="player-mgmt-controls">
              <!-- No player management controls for welcome users -->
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
      
    </div>
  </div>

  <!-- Load JavaScript modules -->
  <script src="js/utils-complete.js"></script>
  <script src="js/main-complete.js"></script>
  <script src="js/ui-complete.js"></script>
  <script src="js/api-complete.js"></script>
  <script src="js/validation-complete.js"></script>
  
  <script>
    // Pass user data to JavaScript
    window.userRole = 'welcome';
    window.userId = <?php echo $_SESSION['user_id'] ?? 'null'; ?>;
    window.userLadderId = <?php echo $user_ladder_id ?? 'null'; ?>;
    window.userLadderSlug = '<?php echo $_SESSION['ladder_slug'] ?? 'welcome-zone'; ?>';
    window.userName = '<?php echo htmlspecialchars($user_name); ?>';
    window.userEmail = '<?php echo htmlspecialchars($user_email); ?>';
    window.userPermissions = <?php echo json_encode($permissions); ?>;
    
    // Set welcome mode
    window.isWelcomeMode = true;
    window.currentOrg = '__ALL__';
    
    // Welcome dashboard initialization
    document.addEventListener('DOMContentLoaded', function() {
      console.log('Welcome Dashboard initialized');
      
      // Initialize logout
      const logoutBtn = document.getElementById('logoutBtn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
          window.location.href = 'logout.php';
        });
      }
    });
  </script>
</body>
</html>
