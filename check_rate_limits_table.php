<?php
/**
 * Check Rate Limits Table Status
 * Investigates if rate_limits table exists and its current state
 */

require_once 'api/core/config.php';

try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
        DB_USER, DB_PASS,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );
    
    echo "🔍 Checking Rate Limits Table Status...\n\n";
    
    // Check if rate_limits table exists
    $stmt = $pdo->query("SHOW TABLES LIKE 'rate_limits'");
    if ($stmt->rowCount() > 0) {
        echo "✅ rate_limits table EXISTS\n";
        
        // Get table structure
        echo "\n📋 Table Structure:\n";
        $stmt = $pdo->query("DESCRIBE rate_limits");
        $columns = $stmt->fetchAll();
        foreach ($columns as $col) {
            echo "   - {$col['Field']} ({$col['Type']})\n";
        }
        
        // Check if table has data
        $stmt = $pdo->query("SELECT COUNT(*) as count FROM rate_limits");
        $count = $stmt->fetch()['count'];
        echo "\n📊 Records in table: {$count}\n";
        
        if ($count > 0) {
            echo "\n🔍 Sample records:\n";
            $stmt = $pdo->query("SELECT * FROM rate_limits LIMIT 5");
            $records = $stmt->fetchAll();
            foreach ($records as $record) {
                echo "   - ID: {$record['id']}, Identifier: {$record['identifier']}, Endpoint: {$record['endpoint']}, Count: {$record['request_count']}\n";
            }
        }
        
        // Check if table is being used (has recent activity)
        $stmt = $pdo->query("SELECT COUNT(*) as recent FROM rate_limits WHERE last_request > DATE_SUB(NOW(), INTERVAL 1 HOUR)");
        $recent = $stmt->fetch()['recent'];
        echo "\n⏰ Recent activity (last hour): {$recent} records\n";
        
        if ($recent > 0) {
            echo "✅ Table appears to be ACTIVE\n";
        } else {
            echo "⚠️ Table exists but no recent activity\n";
        }
        
    } else {
        echo "❌ rate_limits table does NOT exist\n";
        echo "💡 You can create it using: setup_rate_limiting.php\n";
    }
    
    // Check if rate limiter class exists
    if (file_exists('api/core/rate_limiter.php')) {
        echo "\n✅ RateLimiter class file exists\n";
    } else {
        echo "\n❌ RateLimiter class file missing\n";
    }
    
    // Check if rate limiting is integrated in bootstrap
    $bootstrapContent = file_get_contents('api/core/_bootstrap.php');
    if (strpos($bootstrapContent, 'RateLimiter') !== false) {
        echo "✅ Rate limiting is integrated in _bootstrap.php\n";
    } else {
        echo "⚠️ Rate limiting may not be integrated in _bootstrap.php\n";
    }
    
    echo "\n🎯 Summary:\n";
    if ($stmt->rowCount() > 0) {
        echo "   - rate_limits table: EXISTS\n";
        echo "   - Records: {$count}\n";
        echo "   - Recent activity: " . ($recent > 0 ? 'YES' : 'NO') . "\n";
        echo "   - Status: " . ($recent > 0 ? 'ACTIVE' : 'INACTIVE') . "\n";
    } else {
        echo "   - rate_limits table: MISSING\n";
        echo "   - Action needed: Create table\n";
    }
    
} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
