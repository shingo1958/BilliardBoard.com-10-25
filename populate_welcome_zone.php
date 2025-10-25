<?php
/**
 * Populate Welcome Zone Ladder with 6 Fictitious Players
 * This script adds players directly to the database without requiring email/password setup
 */

require_once 'api/core/_bootstrap.php';

try {
    // First, find the Welcome Zone ladder
    $ladderStmt = $pdo->prepare("SELECT id, name FROM ladders WHERE name = 'Welcome Zone' LIMIT 1");
    $ladderStmt->execute();
    $ladder = $ladderStmt->fetch();
    
    if (!$ladder) {
        echo "Error: Welcome Zone ladder not found. Please create it first.\n";
        exit;
    }
    
    $ladderId = $ladder['id'];
    echo "Found ladder: {$ladder['name']} (ID: $ladderId)\n";
    
    // Define 6 fictitious players
    $players = [
        [
            'name' => 'Alex Thompson',
            'email' => 'alex.thompson@example.com',
            'phone' => '(555) 123-4567',
            'notes' => 'Experienced player, prefers 8-ball'
        ],
        [
            'name' => 'Sarah Martinez',
            'email' => 'sarah.martinez@example.com', 
            'phone' => '(555) 234-5678',
            'notes' => 'New to competitive play, eager to learn'
        ],
        [
            'name' => 'Mike Johnson',
            'email' => 'mike.johnson@example.com',
            'phone' => '(555) 345-6789',
            'notes' => 'Veteran player, great teacher'
        ],
        [
            'name' => 'Emma Davis',
            'email' => 'emma.davis@example.com',
            'phone' => '(555) 456-7890',
            'notes' => 'Consistent player, good sportsmanship'
        ],
        [
            'name' => 'Chris Wilson',
            'email' => 'chris.wilson@example.com',
            'phone' => '(555) 567-8901',
            'notes' => 'Strategic player, loves the mental game'
        ],
        [
            'name' => 'Lisa Brown',
            'email' => 'lisa.brown@example.com',
            'phone' => '(555) 678-9012',
            'notes' => 'Quick learner, improving rapidly'
        ]
    ];
    
    // Insert players into the database
    $insertStmt = $pdo->prepare("
        INSERT INTO players (name, email, phone, notes, ladder_id, status, role, password, created_at, updated_at) 
        VALUES (?, ?, ?, ?, ?, 'active', 'player', '', NOW(), NOW())
    ");
    
    $successCount = 0;
    
    foreach ($players as $player) {
        try {
            $insertStmt->execute([
                $player['name'],
                $player['email'],
                $player['phone'],
                $player['notes'],
                $ladderId
            ]);
            
            $playerId = $pdo->lastInsertId();
            echo "✓ Added player: {$player['name']} (ID: $playerId)\n";
            $successCount++;
            
        } catch (PDOException $e) {
            if ($e->getCode() == 23000) { // Duplicate entry
                echo "⚠ Player already exists: {$player['name']}\n";
            } else {
                echo "✗ Error adding {$player['name']}: " . $e->getMessage() . "\n";
            }
        }
    }
    
    echo "\n=== SUMMARY ===\n";
    echo "Successfully added: $successCount players\n";
    echo "Ladder: {$ladder['name']}\n";
    echo "Total players in ladder: " . ($successCount + $ladderStmt->rowCount()) . "\n";
    
    // Verify the players were added
    $verifyStmt = $pdo->prepare("
        SELECT COUNT(*) as count 
        FROM players 
        WHERE ladder_id = ? AND status = 'active'
    ");
    $verifyStmt->execute([$ladderId]);
    $result = $verifyStmt->fetch();
    
    echo "Verification: {$result['count']} active players in Welcome Zone ladder\n";
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    exit(1);
}
?>
