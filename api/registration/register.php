<?php
/**
 * UPDATED Registration API - FORCE RELOAD
 * Creates a player entry directly in the players table
 * No authentication or complex user management
 * UPDATED: 2025-10-17 8:30 PM
 */
require_once __DIR__ . '/../core/_bootstrap.php';

header('Content-Type: application/json');

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    APIErrorHandler::handleMethodError();
}

try {
    // Get raw input first
    $rawInput = file_get_contents('php://input');
    
    // Parse JSON data
    $input = json_decode($rawInput, true);
    
    
    // Check if password field is present
    if (!isset($input['password'])) {
        APIErrorHandler::handleValidationError('Password field is missing from request');
    }
    
    if (!$input) {
        APIErrorHandler::handleJSONError();
    }
    
    // Validate required fields
    $requiredFields = ['fullName', 'email', 'ladder', 'password'];
    foreach ($requiredFields as $field) {
        if (empty($input[$field])) {
            APIErrorHandler::handleValidationError(ucfirst($field) . ' is required');
        }
    }
    
    $fullName = trim($input['fullName']);
    $email = trim($input['email']);
    $phone = trim($input['phone'] ?? '');
    $ladderSlug = trim($input['ladder']);
    $password = $input['password'];
    
    // Enhanced input validation
    $errors = [];
    
    // Validate full name
    if (strlen($fullName) < 2 || strlen($fullName) > 120) {
        $errors[] = 'Full name must be between 2 and 120 characters';
    }
    if (!preg_match('/^[a-zA-Z\s\-\'\.]+$/', $fullName)) {
        $errors[] = 'Full name contains invalid characters';
    }
    
    // Validate email
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors[] = 'Invalid email address format';
    }
    if (strlen($email) > 160) {
        $errors[] = 'Email address is too long';
    }
    
    // Validate phone (optional but if provided, must be valid)
    if (!empty($phone)) {
        if (strlen($phone) > 50) {
            $errors[] = 'Phone number is too long';
        }
        if (!preg_match('/^[\d\s\-\+\(\)]+$/', $phone)) {
            $errors[] = 'Phone number contains invalid characters';
        }
    }
    
    // Validate ladder (slug format)
    if (strlen($ladderSlug) < 2 || strlen($ladderSlug) > 50) {
        $errors[] = 'Ladder name must be between 2 and 50 characters';
    }
    if (!preg_match('/^[a-zA-Z0-9\-_]+$/', $ladderSlug)) {
        $errors[] = 'Ladder name contains invalid characters (only letters, numbers, hyphens, and underscores allowed)';
    }
    
    // Validate password
    if (strlen($password) < 6) {
        $errors[] = 'Password must be at least 6 characters';
    }
    if (strlen($password) > 255) {
        $errors[] = 'Password is too long';
    }
    
    // Return validation errors
    if (!empty($errors)) {
        APIErrorHandler::handleValidationError($errors);
    }
    
    // Sanitize inputs for XSS prevention
    $fullName = htmlspecialchars($fullName, ENT_QUOTES, 'UTF-8');
    $email = htmlspecialchars($email, ENT_QUOTES, 'UTF-8');
    $phone = htmlspecialchars($phone, ENT_QUOTES, 'UTF-8');
    $ladderSlug = htmlspecialchars($ladderSlug, ENT_QUOTES, 'UTF-8');
    
    // Check if ladder exists
    $ladderStmt = $pdo->prepare("SELECT id FROM ladders WHERE slug = ?");
    $ladderStmt->execute([$ladderSlug]);
    $ladder = $ladderStmt->fetch();
    
    if (!$ladder) {
        APIErrorHandler::handleNotFoundError('Selected ladder not found');
    }
    
    $ladderId = $ladder['id'];
    
    // Hash the password
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    // Check if email already exists in this ladder
    $emailCheck = $pdo->prepare("SELECT id FROM players WHERE email = ? AND ladder_id = ?");
    $emailCheck->execute([$email, $ladderId]);
    
    if ($emailCheck->fetch()) {
        APIErrorHandler::sendError(409, 'Email already registered for this ladder');
    }
    
    // Insert new player
    $insertStmt = $pdo->prepare("
        INSERT INTO players (ladder_id, name, email, phone, password, created_at, updated_at) 
        VALUES (?, ?, ?, ?, ?, NOW(), NOW())
    ");
    
    // Debug: Log the insert data
    
    $insertResult = $insertStmt->execute([$ladderId, $fullName, $email, $phone, $hashedPassword]);
    
    if (!$insertResult) {
        APIErrorHandler::handleServerError('Failed to create user account');
    }
    
    $playerId = $pdo->lastInsertId();
    
    
    // Verify the user was actually created with password
    $verifyStmt = $pdo->prepare("SELECT id, password FROM players WHERE id = ?");
    $verifyStmt->execute([$playerId]);
    $verifyUser = $verifyStmt->fetch();
    
    if (!$verifyUser || empty($verifyUser['password'])) {
        APIErrorHandler::handleServerError('User account created but password not set');
    }
    
    // Return success
    echo json_encode([
        'success' => true,
        'message' => 'FORCE RELOAD SUCCESS - Password stored!',
        'player_id' => $playerId,
        'ladder_id' => $ladderId,
        'api_version' => 'FORCE-RELOAD-2025-10-17',
        'debug' => 'This confirms the API was reloaded'
    ]);
    
} catch (PDOException $e) {
    APIErrorHandler::handleDatabaseError($e);
} catch (Exception $e) {
    APIErrorHandler::handleServerError();
}
?>
