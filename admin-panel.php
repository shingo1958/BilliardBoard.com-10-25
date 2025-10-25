<?php
/**
 * Comprehensive Admin Panel
 * Test and monitor all aspects of the BilliardBoard project
 */
require_once 'api/config.php';

// Database connection
try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
        DB_USER, DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
    );
} catch (PDOException $e) {
    die("Database connection failed: " . $e->getMessage());
}

// Get system information
$systemInfo = [
    'php_version' => PHP_VERSION,
    'server_software' => $_SERVER['SERVER_SOFTWARE'] ?? 'Unknown',
    'document_root' => $_SERVER['DOCUMENT_ROOT'] ?? 'Unknown',
    'current_time' => date('Y-m-d H:i:s'),
    'timezone' => date_default_timezone_get()
];

// Database tables check
$tables = [];
try {
    $stmt = $pdo->query("SHOW TABLES");
    $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
} catch (PDOException $e) {
    $tables = ['Error: ' . $e->getMessage()];
}

// Get table statistics
$tableStats = [];
foreach ($tables as $table) {
    try {
        $count = $pdo->query("SELECT COUNT(*) FROM `$table`")->fetchColumn();
        $tableStats[$table] = $count;
    } catch (PDOException $e) {
        $tableStats[$table] = 'Error: ' . $e->getMessage();
    }
}

// Test API endpoints
$apiTests = [];
$endpoints = ['players.php', 'ladders.php', 'challenges.php', 'matches.php'];

foreach ($endpoints as $endpoint) {
    $apiTests[$endpoint] = [
        'file_exists' => file_exists("api/$endpoint"),
        'readable' => is_readable("api/$endpoint"),
        'size' => file_exists("api/$endpoint") ? filesize("api/$endpoint") : 0
    ];
}

// Check for recent activity (last 24 hours)
$recentActivity = [];
try {
    // Check for recent matches
    $stmt = $pdo->query("SELECT COUNT(*) FROM matches WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)");
    $recentActivity['matches_24h'] = $stmt->fetchColumn();
    
    // Check for recent challenges
    $stmt = $pdo->query("SELECT COUNT(*) FROM challenges WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)");
    $recentActivity['challenges_24h'] = $stmt->fetchColumn();
    
    // Check for recent players
    $stmt = $pdo->query("SELECT COUNT(*) FROM players WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)");
    $recentActivity['players_24h'] = $stmt->fetchColumn();
} catch (PDOException $e) {
    $recentActivity['error'] = $e->getMessage();
}

// Check file system
$fileSystem = [
    'admin_php_exists' => file_exists('admin.php'),
    'app_css_exists' => file_exists('app.css'),
    'js_files' => [
        'main_complete_js' => file_exists('js/main-complete.js'),
        'api_complete_js' => file_exists('js/api-complete.js'),
        'ui_complete_js' => file_exists('js/ui-complete.js'),
        'utils_complete_js' => file_exists('js/utils-complete.js'),
        'validation_complete_js' => file_exists('js/validation-complete.js')
    ]
];

// Test database queries
$dbTests = [];
try {
    // Test basic queries
    $dbTests['players_count'] = $pdo->query("SELECT COUNT(*) FROM players")->fetchColumn();
    $dbTests['ladders_count'] = $pdo->query("SELECT COUNT(*) FROM ladders")->fetchColumn();
    $dbTests['challenges_count'] = $pdo->query("SELECT COUNT(*) FROM challenges")->fetchColumn();
    $dbTests['matches_count'] = $pdo->query("SELECT COUNT(*) FROM matches")->fetchColumn();
    
    // Test complex queries
    $stmt = $pdo->query("SELECT p.name, l.name as ladder_name FROM players p LEFT JOIN ladders l ON p.ladder_id = l.id LIMIT 5");
    $dbTests['player_ladder_join'] = $stmt->fetchAll();
    
} catch (PDOException $e) {
    $dbTests['error'] = $e->getMessage();
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>BilliardBoard Admin Panel</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
        .header { background: #1f2937; color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
        .header h1 { font-size: 24px; margin-bottom: 8px; }
        .header p { opacity: 0.8; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }
        .card { background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .card h2 { color: #1f2937; margin-bottom: 15px; font-size: 18px; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px; }
        .status { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; }
        .status.success { background: #d1fae5; color: #065f46; }
        .status.error { background: #fee2e2; color: #991b1b; }
        .status.warning { background: #fef3c7; color: #92400e; }
        .status.info { background: #dbeafe; color: #1e40af; }
        .table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        .table th, .table td { padding: 8px; text-align: left; border-bottom: 1px solid #e5e7eb; }
        .table th { background: #f9fafb; font-weight: 600; }
        .refresh-btn { background: #3b82f6; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; margin-bottom: 20px; }
        .refresh-btn:hover { background: #2563eb; }
        .json-display { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 4px; padding: 10px; font-family: monospace; font-size: 12px; max-height: 200px; overflow-y: auto; }
        .metric { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #f3f4f6; }
        .metric:last-child { border-bottom: none; }
        .metric-label { font-weight: 500; }
        .metric-value { font-weight: 600; color: #1f2937; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎱 BilliardBoard Admin Panel</h1>
            <p>System monitoring and testing dashboard - <?= $systemInfo['current_time'] ?></p>
        </div>

        <button class="refresh-btn" onclick="location.reload()">🔄 Refresh All Data</button>

        <div class="grid">
            <!-- System Information -->
            <div class="card">
                <h2>🖥️ System Information</h2>
                <div class="metric">
                    <span class="metric-label">PHP Version</span>
                    <span class="metric-value"><?= $systemInfo['php_version'] ?></span>
                </div>
                <div class="metric">
                    <span class="metric-label">Server</span>
                    <span class="metric-value"><?= $systemInfo['server_software'] ?></span>
                </div>
                <div class="metric">
                    <span class="metric-label">Timezone</span>
                    <span class="metric-value"><?= $systemInfo['timezone'] ?></span>
                </div>
                <div class="metric">
                    <span class="metric-label">Document Root</span>
                    <span class="metric-value"><?= basename($systemInfo['document_root']) ?></span>
                </div>
            </div>

            <!-- Database Status -->
            <div class="card">
                <h2>🗄️ Database Status</h2>
                <div class="metric">
                    <span class="metric-label">Connection</span>
                    <span class="status success">✅ Connected</span>
                </div>
                <div class="metric">
                    <span class="metric-label">Tables Found</span>
                    <span class="metric-value"><?= count($tables) ?></span>
                </div>
                <div class="metric">
                    <span class="metric-label">Database</span>
                    <span class="metric-value"><?= DB_NAME ?></span>
                </div>
            </div>

            <!-- Table Statistics -->
            <div class="card">
                <h2>📊 Table Statistics</h2>
                <?php foreach ($tableStats as $table => $count): ?>
                <div class="metric">
                    <span class="metric-label"><?= htmlspecialchars($table) ?></span>
                    <span class="metric-value"><?= is_numeric($count) ? number_format($count) : $count ?></span>
                </div>
                <?php endforeach; ?>
            </div>

            <!-- Recent Activity -->
            <div class="card">
                <h2>📈 Recent Activity (24h)</h2>
                <?php if (isset($recentActivity['error'])): ?>
                    <div class="status error">❌ <?= htmlspecialchars($recentActivity['error']) ?></div>
                <?php else: ?>
                    <div class="metric">
                        <span class="metric-label">New Matches</span>
                        <span class="metric-value"><?= $recentActivity['matches_24h'] ?></span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">New Challenges</span>
                        <span class="metric-value"><?= $recentActivity['challenges_24h'] ?></span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">New Players</span>
                        <span class="metric-value"><?= $recentActivity['players_24h'] ?></span>
                    </div>
                <?php endif; ?>
            </div>

            <!-- API Endpoints -->
            <div class="card">
                <h2>🔌 API Endpoints</h2>
                <?php foreach ($apiTests as $endpoint => $info): ?>
                <div class="metric">
                    <span class="metric-label"><?= htmlspecialchars($endpoint) ?></span>
                    <span class="status <?= $info['file_exists'] ? 'success' : 'error' ?>">
                        <?= $info['file_exists'] ? '✅' : '❌' ?>
                        <?= $info['file_exists'] ? number_format($info['size']) . ' bytes' : 'Missing' ?>
                    </span>
                </div>
                <?php endforeach; ?>
            </div>

            <!-- File System -->
            <div class="card">
                <h2>📁 File System</h2>
                <div class="metric">
                    <span class="metric-label">admin.php</span>
                    <span class="status <?= $fileSystem['admin_php_exists'] ? 'success' : 'error' ?>">
                        <?= $fileSystem['admin_php_exists'] ? '✅' : '❌' ?>
                    </span>
                </div>
                <div class="metric">
                    <span class="metric-label">app.css</span>
                    <span class="status <?= $fileSystem['app_css_exists'] ? 'success' : 'error' ?>">
                        <?= $fileSystem['app_css_exists'] ? '✅' : '❌' ?>
                    </span>
                </div>
                <h3 style="margin-top: 15px; margin-bottom: 10px; font-size: 14px;">JavaScript Files:</h3>
                <?php foreach ($fileSystem['js_files'] as $file => $exists): ?>
                <div class="metric">
                    <span class="metric-label"><?= str_replace('_', '-', $file) ?>.js</span>
                    <span class="status <?= $exists ? 'success' : 'error' ?>">
                        <?= $exists ? '✅' : '❌' ?>
                    </span>
                </div>
                <?php endforeach; ?>
            </div>

            <!-- Database Tests -->
            <div class="card">
                <h2>🧪 Database Tests</h2>
                <?php if (isset($dbTests['error'])): ?>
                    <div class="status error">❌ <?= htmlspecialchars($dbTests['error']) ?></div>
                <?php else: ?>
                    <div class="metric">
                        <span class="metric-label">Players</span>
                        <span class="metric-value"><?= number_format($dbTests['players_count']) ?></span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Ladders</span>
                        <span class="metric-value"><?= number_format($dbTests['ladders_count']) ?></span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Challenges</span>
                        <span class="metric-value"><?= number_format($dbTests['challenges_count']) ?></span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Matches</span>
                        <span class="metric-value"><?= number_format($dbTests['matches_count']) ?></span>
                    </div>
                <?php endif; ?>
            </div>

            <!-- Quick Actions -->
            <div class="card">
                <h2>⚡ Quick Actions</h2>
                <div style="display: flex; flex-direction: column; gap: 10px;">
                    <a href="admin.php" target="_blank" style="display: block; padding: 10px; background: #3b82f6; color: white; text-decoration: none; border-radius: 6px; text-align: center;">
                        🎱 Open Main Admin
                    </a>
                    <a href="index.html" target="_blank" style="display: block; padding: 10px; background: #10b981; color: white; text-decoration: none; border-radius: 6px; text-align: center;">
                        🏠 Open Landing Page
                    </a>
                    <button onclick="testAPI()" style="padding: 10px; background: #f59e0b; color: white; border: none; border-radius: 6px; cursor: pointer;">
                        🧪 Test API Endpoints
                    </button>
                    <button onclick="showSystemInfo()" style="padding: 10px; background: #8b5cf6; color: white; border: none; border-radius: 6px; cursor: pointer;">
                        📋 Show System Info
                    </button>
                </div>
            </div>
        </div>

        <!-- API Test Results -->
        <div id="apiTestResults" style="margin-top: 20px; display: none;"></div>
    </div>

    <script>
        async function testAPI() {
            const resultsDiv = document.getElementById('apiTestResults');
            resultsDiv.style.display = 'block';
            resultsDiv.innerHTML = '<div class="card"><h2>🧪 API Test Results</h2><p>Testing endpoints...</p></div>';
            
            const endpoints = ['players.php', 'ladders.php', 'challenges.php', 'matches.php'];
            let results = '<div class="card"><h2>🧪 API Test Results</h2>';
            
            for (const endpoint of endpoints) {
                try {
                    const response = await fetch(`api/${endpoint}`, {
                        method: 'GET',
                        headers: { 'Content-Type': 'application/json' }
                    });
                    
                    const status = response.ok ? 'success' : 'error';
                    const icon = response.ok ? '✅' : '❌';
                    results += `<div class="metric"><span class="metric-label">${endpoint}</span><span class="status ${status}">${icon} ${response.status}</span></div>`;
                } catch (error) {
                    results += `<div class="metric"><span class="metric-label">${endpoint}</span><span class="status error">❌ Error</span></div>`;
                }
            }
            
            results += '</div>';
            resultsDiv.innerHTML = results;
        }
        
        function showSystemInfo() {
            const info = {
                userAgent: navigator.userAgent,
                language: navigator.language,
                platform: navigator.platform,
                cookieEnabled: navigator.cookieEnabled,
                onLine: navigator.onLine,
                screenResolution: `${screen.width}x${screen.height}`,
                viewportSize: `${window.innerWidth}x${window.innerHeight}`,
                timestamp: new Date().toISOString()
            };
            
            const resultsDiv = document.getElementById('apiTestResults');
            resultsDiv.style.display = 'block';
            resultsDiv.innerHTML = `
                <div class="card">
                    <h2>📋 Browser System Info</h2>
                    <div class="json-display">${JSON.stringify(info, null, 2)}</div>
                </div>
            `;
        }
    </script>
</body>
</html>

