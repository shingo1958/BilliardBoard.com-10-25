<?php
/**
 * Login API
 * Handles user authentication with email and password
 */
require_once __DIR__ . '/../core/_bootstrap.php';

header('Content-Type: application/json');

// Configure secure session cookies BEFORE starting session
ini_set('session.cookie_httponly', 1);        // Prevent XSS access to cookies
ini_set('session.cookie_secure', 1);           // Only send over HTTPS
ini_set('session.cookie_samesite', 'Strict');  // Prevent CSRF attacks

// Start session
session_start();

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

try {
    // Get input data
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        APIErrorHandler::handleJSONError();
    }
    
    // Validate required fields
    if (empty($input['email']) || empty($input['password'])) {
        APIErrorHandler::handleValidationError('Email and password are required');
    }
    
    $email = trim($input['email']);
    $password = $input['password'];
    
    // Enhanced input validation
    $errors = [];
    
    // Validate email format
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors[] = 'Invalid email address format';
    }
    if (strlen($email) > 160) {
        $errors[] = 'Email address is too long';
    }
    
    // Validate password length
    if (strlen($password) < 1) {
        $errors[] = 'Password cannot be empty';
    }
    if (strlen($password) > 255) {
        $errors[] = 'Password is too long';
    }
    
    // Return validation errors
    if (!empty($errors)) {
        APIErrorHandler::handleValidationError($errors);
    }
    
    // Sanitize email for XSS prevention
    $email = htmlspecialchars($email, ENT_QUOTES, 'UTF-8');
    
    // Rate limiting check
    require_once __DIR__ . '/../core/rate_limiter.php';
    $rateLimiter = new RateLimiter($pdo);
    
    $clientIP = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $rateLimitResult = $rateLimiter->checkRateLimit($clientIP, 'login');
    
    if (!$rateLimitResult['allowed']) {
        http_response_code(429);
        echo json_encode(['error' => $rateLimitResult['message']]);
        exit;
    }
    
    // Basic email validation
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid email address']);
        exit;
    }
    
    // Find user by email
    $stmt = $pdo->prepare("
        SELECT p.id, p.name, p.email, p.password, p.ladder_id, p.status, p.role,
               l.name as ladder_name, l.slug as ladder_slug
        FROM players p 
        LEFT JOIN ladders l ON p.ladder_id = l.id 
        WHERE p.email = ?
    ");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    
    
    if (!$user) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid email or password']);
        exit;
    }
    
    // Check if user is active
    if ($user['status'] !== 'active') {
        http_response_code(401);
        echo json_encode(['error' => 'Account is not active. Please contact an administrator.']);
        exit;
    }
    
    // Verify password
    $passwordMatch = password_verify($password, $user['password']);
    
    if (!$passwordMatch) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid email or password']);
        exit;
    }
    
    // Create session
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_name'] = $user['name'];
    $_SESSION['user_email'] = $user['email'];
    $_SESSION['ladder_id'] = $user['ladder_id'];
    $_SESSION['ladder_name'] = $user['ladder_name'];
    $_SESSION['ladder_slug'] = $user['ladder_slug'];
    $_SESSION['user_role'] = $user['role'];
    $_SESSION['logged_in'] = true;
    $_SESSION['login_time'] = time();
    
    // Regenerate session ID for security (prevents session fixation)
    session_regenerate_id(true);
    
    // Update last login time
    $updateStmt = $pdo->prepare("UPDATE players SET updated_at = NOW() WHERE id = ?");
    $updateStmt->execute([$user['id']]);
    
    // Record successful login (reset rate limiting)
    $rateLimiter->recordSuccess($clientIP, 'login');
    
    // Return success
    echo json_encode([
        'success' => true,
        'message' => 'Login successful',
        'user' => [
            'id' => $user['id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'ladder_name' => $user['ladder_name'],
            'role' => $user['role']
        ]
    ]);
    
} catch (PDOException $e) {
    APIErrorHandler::handleDatabaseError($e);
} catch (Exception $e) {
    APIErrorHandler::handleServerError();
}
?>
