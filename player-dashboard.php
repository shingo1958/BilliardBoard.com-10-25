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

// Check if user is a player (not admin or guest)
$user_role = $_SESSION['user_role'] ?? 'player';
if ($user_role !== 'player') {
    // Redirect admins/guests to admin panel
    header('Location: admin.php');
    exit;
}

// User is authenticated player, continue with page
$user_name = $_SESSION['user_name'] ?? 'Player';
$user_email = $_SESSION['user_email'] ?? '';
$ladder_name = $_SESSION['ladder_name'] ?? '';
$user_ladder_id = $_SESSION['ladder_id'] ?? null;
$user_id = $_SESSION['user_id'] ?? null;
?>
<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Player Dashboard - BilliardBoard</title>
  <link rel="stylesheet" href="css/app.css">
  <link rel="icon" type="image/x-icon" href="favicon.ico">
</head>
<body class="player-dashboard">
  <header class="header">
    <div class="header-content">
      <h1 class="logo">
        <a href="index.html">BilliardBoard</a>
      </h1>
      <div class="user-info">
        <span class="user-name">Welcome, <?php echo htmlspecialchars($user_name); ?>!</span>
        <span class="ladder-name"><?php echo htmlspecialchars($ladder_name); ?></span>
        <a href="logout.php" class="logout-btn">Logout</a>
      </div>
    </div>
  </header>

  <main class="main-content">
    <div class="dashboard-container">
      
      <!-- Player Stats Card -->
      <section class="card player-stats">
        <h2 class="section-header">Your Stats</h2>
        <div class="stats-grid">
          <div class="stat-item">
            <span class="stat-label">Rank</span>
            <span class="stat-value" id="playerRank">-</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Points</span>
            <span class="stat-value" id="playerPoints">0</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Wins</span>
            <span class="stat-value" id="playerWins">0</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Losses</span>
            <span class="stat-value" id="playerLosses">0</span>
          </div>
        </div>
      </section>

      <!-- Ladder Leaderboard -->
      <section class="card">
        <h2 class="section-header">Ladder Leaderboard</h2>
        <div class="section-body">
          <div id="leaderboardTable" class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player</th>
                  <th>Points</th>
                  <th>Wins</th>
                  <th>Losses</th>
                </tr>
              </thead>
              <tbody id="leaderboardBody">
                <!-- Leaderboard will be populated by JavaScript -->
              </tbody>
            </table>
          </div>
          <div id="leaderboard-mobile-cards" class="mobile-card-view"></div>
        </div>
      </section>

      <!-- Active Challenges -->
      <section class="card">
        <h2 class="section-header">Your Challenges</h2>
        <div class="section-body">
          <div class="challenge-actions">
            <button id="createChallengeBtn" class="btn btn-primary">Create Challenge</button>
          </div>
          <div id="challengesTable" class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Challenger</th>
                  <th>Defender</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="challengesBody">
                <!-- Challenges will be populated by JavaScript -->
              </tbody>
            </table>
          </div>
          <div id="challenges-mobile-cards" class="mobile-card-view"></div>
        </div>
      </section>

      <!-- Recent Matches -->
      <section class="card">
        <h2 class="section-header">Recent Matches</h2>
        <div class="section-body">
          <div id="matchesTable" class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Winner</th>
                  <th>Loser</th>
                  <th>Score</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody id="matchesBody">
                <!-- Matches will be populated by JavaScript -->
              </tbody>
            </table>
          </div>
          <div id="matches-mobile-cards" class="mobile-card-view"></div>
        </div>
      </section>

    </div>
  </main>

  <!-- Challenge Modal -->
  <div id="challengeModal" class="modal" style="display: none;">
    <div class="modal-content">
      <div class="modal-header">
        <h3>Create Challenge</h3>
        <button class="modal-close">&times;</button>
      </div>
      <div class="modal-body">
        <form id="challengeForm">
          <div class="form-group">
            <label for="defenderSelect">Challenge Player:</label>
            <select id="defenderSelect" name="defender_id" required>
              <option value="">Select a player...</option>
            </select>
          </div>
          <div class="form-group">
            <label for="scheduledDate">Schedule Date (Optional):</label>
            <input type="datetime-local" id="scheduledDate" name="scheduled_at">
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" onclick="closeChallengeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary">Create Challenge</button>
          </div>
        </form>
      </div>
    </div>
  </div>

  <!-- Load JavaScript modules -->
  <script src="js/main-complete.js"></script>
  <script src="js/ui-complete.js"></script>
  <script src="js/api-complete.js"></script>
  <script src="js/validation-complete.js"></script>
  
  <script>
    // Pass user data to JavaScript
    window.userRole = 'player';
    window.userId = <?php echo $user_id ?? 'null'; ?>;
    window.userLadderId = <?php echo $user_ladder_id ?? 'null'; ?>;
    window.userLadderSlug = '<?php echo $_SESSION['ladder_slug'] ?? ''; ?>';
    window.userName = '<?php echo htmlspecialchars($user_name); ?>';
    window.userEmail = '<?php echo htmlspecialchars($user_email); ?>';
    
    // Debug information
    console.log('Player Dashboard Debug Info:');
    console.log('User ID:', window.userId);
    console.log('Ladder ID:', window.userLadderId);
    console.log('Ladder Slug:', window.userLadderSlug);
    console.log('User Name:', window.userName);
    
    // Player-specific initialization
    document.addEventListener('DOMContentLoaded', function() {
      // Initialize player dashboard
      initializePlayerDashboard();
    });
    
    function initializePlayerDashboard() {
      console.log('Initializing Player Dashboard...');
      
      // Check if required data is available
      if (!window.userId || !window.userLadderSlug) {
        console.error('Missing required user data:', {
          userId: window.userId,
          ladderSlug: window.userLadderSlug
        });
        return;
      }
      
      // Load player stats
      loadPlayerStats();
      
      // Load ladder leaderboard
      loadLeaderboard();
      
      // Load player's challenges
      loadPlayerChallenges();
      
      // Load recent matches
      loadRecentMatches();
      
      // Setup challenge creation
      setupChallengeCreation();
    }
    
    async function loadPlayerStats() {
      try {
        const response = await fetch(`api/endpoints/players.php?ladder=${window.userLadderSlug}`, {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        const currentPlayer = data.players.find(p => p.id === window.userId);
        
        if (currentPlayer) {
          document.getElementById('playerRank').textContent = currentPlayer.rank || 'N/A';
          document.getElementById('playerPoints').textContent = currentPlayer.points;
          document.getElementById('playerWins').textContent = currentPlayer.wins_m;
          document.getElementById('playerLosses').textContent = currentPlayer.losses_m;
          document.getElementById('playerForfeits').textContent = currentPlayer.forfeits;
        }
      } catch (error) {
        console.error('Error loading player stats:', error);
        document.getElementById('playerRank').textContent = 'Error';
        document.getElementById('playerPoints').textContent = 'Error';
        document.getElementById('playerWins').textContent = 'Error';
        document.getElementById('playerLosses').textContent = 'Error';
        document.getElementById('playerForfeits').textContent = 'Error';
      }
    }
    
    async function loadLeaderboard() {
      try {
        const response = await fetch(`api/endpoints/leaderboard.php?ladder=${window.userLadderSlug}`, {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        const leaderboardList = document.getElementById('leaderboardList');
        leaderboardList.innerHTML = '';
        
        data.players.forEach(player => {
          const listItem = document.createElement('li');
          listItem.innerHTML = `
            <span>${player.rank || 'N/A'}. ${player.name}</span>
            <span>${player.points} pts</span>
          `;
          leaderboardList.appendChild(listItem);
        });
      } catch (error) {
        console.error('Error loading leaderboard:', error);
        document.getElementById('leaderboardList').innerHTML = '<li>Error loading leaderboard.</li>';
      }
    }
    
    async function loadPlayerChallenges() {
      try {
        const response = await fetch(`api/endpoints/challenges.php?ladder=${window.userLadderSlug}`, {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        const challengesBody = document.getElementById('challengesBody');
        challengesBody.innerHTML = '';
        
        const relevantChallenges = data.challenges.filter(c => 
          c.challenger_id === window.userId || c.defender_id === window.userId
        );
        
        if (relevantChallenges.length === 0) {
          challengesBody.innerHTML = '<tr><td colspan="5">No active challenges.</td></tr>';
          return;
        }
        
        relevantChallenges.forEach(challenge => {
          const row = document.createElement('tr');
          row.innerHTML = `
            <td>${challenge.challenger_name}</td>
            <td>${challenge.defender_name}</td>
            <td><span class="status-badge status-${challenge.status}">${challenge.status}</span></td>
            <td>${new Date(challenge.created_at).toLocaleDateString()}</td>
            <td>
              ${challenge.status === 'pending' && challenge.defender_id === window.userId ? 
                '<button class="btn btn-sm btn-success" onclick="acceptChallenge(' + challenge.id + ')">Accept</button>' +
                '<button class="btn btn-sm btn-danger" onclick="declineChallenge(' + challenge.id + ')">Decline</button>' : 
                '<span class="text-muted">No actions</span>'
              }
            </td>
          `;
          challengesBody.appendChild(row);
        });
      } catch (error) {
        console.error('Error loading challenges:', error);
        document.getElementById('challengesBody').innerHTML = '<tr><td colspan="5">Error loading challenges.</td></tr>';
      }
    }
    
    async function loadRecentMatches() {
      try {
        const response = await fetch(`api/endpoints/matches.php?ladder=${window.userLadderSlug}`, {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        const matchesBody = document.getElementById('matchesBody');
        matchesBody.innerHTML = '';
        
        const relevantMatches = data.matches.filter(m => 
          m.winner_id === window.userId || m.loser_id === window.userId
        );
        
        if (relevantMatches.length === 0) {
          matchesBody.innerHTML = '<tr><td colspan="4">No recent matches.</td></tr>';
          return;
        }
        
        relevantMatches.slice(0, 10).forEach(match => {
          const row = document.createElement('tr');
          row.innerHTML = `
            <td>${match.winner_name}</td>
            <td>${match.loser_name}</td>
            <td>${match.challenger_score} - ${match.defender_score}</td>
            <td>${new Date(match.completed_at).toLocaleDateString()}</td>
          `;
          matchesBody.appendChild(row);
        });
      } catch (error) {
        console.error('Error loading matches:', error);
        document.getElementById('matchesBody').innerHTML = '<tr><td colspan="4">Error loading matches.</td></tr>';
      }
    }
    
    function setupChallengeCreation() {
      const createBtn = document.getElementById('createChallengeBtn');
      if (createBtn) {
        createBtn.addEventListener('click', function() {
          // Open challenge creation modal
          document.getElementById('challengeModal').style.display = 'block';
        });
      }
    }
    
    // Challenge action functions
    async function acceptChallenge(challengeId) {
      try {
        const response = await fetch(`api/endpoints/challenges.php`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            action: 'accept',
            challenge_id: challengeId
          })
        });
        
        if (response.ok) {
          loadPlayerChallenges(); // Reload challenges
        } else {
          alert('Error accepting challenge');
        }
      } catch (error) {
        console.error('Error accepting challenge:', error);
        alert('Error accepting challenge');
      }
    }
    
    async function declineChallenge(challengeId) {
      try {
        const response = await fetch(`api/endpoints/challenges.php`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            action: 'decline',
            challenge_id: challengeId
          })
        });
        
        if (response.ok) {
          loadPlayerChallenges(); // Reload challenges
        } else {
          alert('Error declining challenge');
        }
      } catch (error) {
        console.error('Error declining challenge:', error);
        alert('Error declining challenge');
      }
    }
    
    function closeChallengeModal() {
      document.getElementById('challengeModal').style.display = 'none';
    }
  </script>
</body>
</html>
