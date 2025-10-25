<?php
/**
 * Authentication Check API
 * Returns current user authentication status
 */
require_once __DIR__ . '/../core/_bootstrap.php';

header('Content-Type: application/json');

// Start session
session_start();

try {
    // Check if user is logged in
    if (isset($_SESSION['logged_in']) && $_SESSION['logged_in'] === true) {
        echo json_encode([
            'logged_in' => true,
            'user' => [
                'id' => $_SESSION['user_id'] ?? null,
                'name' => $_SESSION['user_name'] ?? null,
                'email' => $_SESSION['user_email'] ?? null,
                'ladder_name' => $_SESSION['ladder_name'] ?? null,
                'role' => $_SESSION['user_role'] ?? null
            ]
        ]);
    } else {
        echo json_encode([
            'logged_in' => false
        ]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Authentication check failed']);
}
?>
