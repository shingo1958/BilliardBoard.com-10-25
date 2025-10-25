<?php
/**
 * Rate Limiting Setup Script for BilliardBoard.com
 * Creates the rate_limits table and initializes the system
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
    
    echo "🔧 Setting up Rate Limiting System...\n\n";
    
    // Create rate_limits table
    $sql = "
    CREATE TABLE IF NOT EXISTS rate_limits (
        id INT AUTO_INCREMENT PRIMARY KEY,
        identifier VARCHAR(255) NOT NULL,
        endpoint VARCHAR(100) NOT NULL,
        request_count INT DEFAULT 1,
        last_request TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        blocked_until TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        INDEX idx_identifier_endpoint (identifier, endpoint),
        INDEX idx_blocked_until (blocked_until),
        INDEX idx_last_request (last_request),
        
        UNIQUE KEY unique_identifier_endpoint (identifier, endpoint)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
    ";
    
    $pdo->exec($sql);
    echo "✅ Rate limits table created successfully\n";
    
    // Test the rate limiter
    require_once 'api/core/rate_limiter.php';
    $rateLimiter = new RateLimiter($pdo);
    
    echo "✅ Rate limiter class loaded successfully\n";
    
    // Test rate limiting
    $testIP = '127.0.0.1';
    $result = $rateLimiter->checkRateLimit($testIP, 'login');
    echo "✅ Rate limiting test passed\n";
    echo "   - Allowed: " . ($result['allowed'] ? 'Yes' : 'No') . "\n";
    echo "   - Remaining: " . $result['remaining'] . "\n";
    
    // Clean up test record
    $rateLimiter->recordSuccess($testIP, 'login');
    echo "✅ Test cleanup completed\n";
    
    echo "\n🎉 Rate limiting system setup complete!\n";
    echo "\n📊 Rate Limits Configured:\n";
    echo "   - Login: 5 attempts per 15 minutes\n";
    echo "   - API: 100 requests per hour\n";
    echo "   - Challenges: 20 requests per hour\n";
    echo "   - Matches: 20 requests per hour\n";
    
    echo "\n🛡️ Security Features:\n";
    echo "   - IP-based rate limiting\n";
    echo "   - Progressive blocking\n";
    echo "   - Automatic cleanup\n";
    echo "   - Brute force protection\n";
    
} catch (Exception $e) {
    echo "❌ Error setting up rate limiting: " . $e->getMessage() . "\n";
    exit(1);
}
?>
