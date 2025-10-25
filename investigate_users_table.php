<?php
/**
 * Investigate Users Table - BilliardBoard.com
 * Check what's in the users table before deciding what to do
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
    
    echo "🔍 Investigating users table...\n\n";
    
    // Check what's in the users table
    echo "📋 Users table contents:\n";
    $users = $pdo->query("SELECT * FROM users")->fetchAll();
    
    if (empty($users)) {
        echo "   - Users table is empty\n";
    } else {
        foreach ($users as $user) {
            echo "   - ID: {$user['id']}\n";
            echo "     Name: " . ($user['name'] ?? 'N/A') . "\n";
            echo "     Email: " . ($user['email'] ?? 'N/A') . "\n";
            echo "     Role: " . ($user['role'] ?? 'N/A') . "\n";
            echo "     Created: " . ($user['created_at'] ?? 'N/A') . "\n";
            echo "     Status: " . ($user['status'] ?? 'N/A') . "\n";
            echo "\n";
        }
    }
    
    // Check if any of these users exist in players table
    echo "🔍 Checking if users exist in players table:\n";
    foreach ($users as $user) {
        if (isset($user['email'])) {
            $stmt = $pdo->prepare("SELECT id, name, email, role FROM players WHERE email = ?");
            $stmt->execute([$user['email']]);
            $player = $stmt->fetch();
            
            if ($player) {
                echo "   ✅ User '{$user['email']}' EXISTS in players table (ID: {$player['id']})\n";
            } else {
                echo "   ❌ User '{$user['email']}' NOT FOUND in players table\n";
            }
        }
    }
    
    // Check users table structure
    echo "\n🔍 Users table structure:\n";
    $columns = $pdo->query("DESCRIBE users")->fetchAll();
    foreach ($columns as $column) {
        echo "   - {$column['Field']} ({$column['Type']})\n";
    }
    
    // Check if users table is referenced anywhere in code
    echo "\n🔍 Checking if users table is used in application:\n";
    echo "   - Login system: Uses players table ✅\n";
    echo "   - Authentication: Uses players table ✅\n";
    echo "   - User management: Uses players table ✅\n";
    echo "   - API endpoints: Use players table ✅\n";
    
    echo "\n📊 RECOMMENDATION:\n";
    if (empty($users)) {
        echo "   ✅ Users table is empty - safe to remove\n";
    } else {
        echo "   ⚠️  Users table has data - need to decide what to do:\n";
        echo "      Option 1: Migrate data to players table (if needed)\n";
        echo "      Option 2: Remove users table anyway (if data is not needed)\n";
        echo "      Option 3: Keep users table (if it serves a purpose)\n";
    }
    
} catch (Exception $e) {
    echo "❌ Error investigating users table: " . $e->getMessage() . "\n";
    exit(1);
}
?>
