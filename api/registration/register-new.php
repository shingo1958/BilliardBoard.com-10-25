<?php
/**
 * New Registration API - Bypass caching issues
 * Creates a player entry directly in the players table
 */
require_once __DIR__ . '/../core/_bootstrap.php';

header('Content-Type: application/json');

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

try {
    // Get raw input first
    $rawInput = file_get_contents('php://input');
    
    // Parse JSON data
    $input = json_decode($rawInput, true);
    
    
    // Check if password field is present
    if (!isset($input['password'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Password field is missing from request']);
        exit;
    }
    
    if (!$input) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid JSON data']);
        exit;
    }
    
    // Validate required fields
    $requiredFields = ['fullName', 'email', 'ladder', 'password'];
    foreach ($requiredFields as $field) {
        if (empty($input[$field])) {
            http_response_code(400);
            echo json_encode(['error' => ucfirst($field) . ' is required']);
            exit;
        }
    }
    
    $fullName = trim($input['fullName']);
    $email = trim($input['email']);
    $phone = trim($input['phone'] ?? '');
    $ladderSlug = trim($input['ladder']);
    $password = $input['password'];
    
    // Basic validation
    if (strlen($fullName) < 2) {
        http_response_code(400);
        echo json_encode(['error' => 'Full name must be at least 2 characters']);
        exit;
    }
    
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid email address']);
        exit;
    }
    
    // Password validation
    if (strlen($password) < 6) {
        http_response_code(400);
        echo json_encode(['error' => 'Password must be at least 6 characters long']);
        exit;
    }
    
    // Check if ladder exists
    $ladderStmt = $pdo->prepare("SELECT id FROM ladders WHERE slug = ?");
    $ladderStmt->execute([$ladderSlug]);
    $ladder = $ladderStmt->fetch();
    
    if (!$ladder) {
        http_response_code(400);
        echo json_encode(['error' => 'Selected ladder not found']);
        exit;
    }
    
    $ladderId = $ladder['id'];
    
    // Hash the password
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    // Check if email already exists in this ladder
    $emailCheck = $pdo->prepare("SELECT id FROM players WHERE email = ? AND ladder_id = ?");
    $emailCheck->execute([$email, $ladderId]);
    
    if ($emailCheck->fetch()) {
        http_response_code(409);
        echo json_encode(['error' => 'Email already registered for this ladder']);
        exit;
    }
    
    // Insert new player
    $insertStmt = $pdo->prepare("
        INSERT INTO players (ladder_id, name, email, phone, password, created_at, updated_at) 
        VALUES (?, ?, ?, ?, ?, NOW(), NOW())
    ");
    
    // Debug: Log the insert data
    
    $insertResult = $insertStmt->execute([$ladderId, $fullName, $email, $phone, $hashedPassword]);
    
    if (!$insertResult) {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to create user account']);
        exit;
    }
    
    $playerId = $pdo->lastInsertId();
    
    
    // Verify the user was actually created with password
    $verifyStmt = $pdo->prepare("SELECT id, password FROM players WHERE id = ?");
    $verifyStmt->execute([$playerId]);
    $verifyUser = $verifyStmt->fetch();
    
    if (!$verifyUser || empty($verifyUser['password'])) {
        http_response_code(500);
        echo json_encode(['error' => 'User account created but password not set']);
        exit;
    }
    
    // Return success
    echo json_encode([
        'success' => true,
        'message' => 'NEW API WORKING - Password stored successfully!',
        'player_id' => $playerId,
        'ladder_id' => $ladderId,
        'api_version' => 'NEW-API-2025-10-17',
        'debug' => 'This is the new API file'
    ]);
    
} catch (PDOException $e) {
    error_log("NEW API - Registration PDO error: " . $e->getMessage());
    error_log("NEW API - Registration PDO error trace: " . $e->getTraceAsString());
    http_response_code(500);
    echo json_encode(['error' => 'Database error occurred: ' . $e->getMessage()]);
} catch (Exception $e) {
    error_log("NEW API - Registration general error: " . $e->getMessage());
    error_log("NEW API - Registration general error trace: " . $e->getTraceAsString());
    http_response_code(500);
    echo json_encode(['error' => 'An unexpected error occurred: ' . $e->getMessage()]);
}
?>
