<?php
/**
 * Database Configuration
 * Loads database credentials from environment file
 * Falls back to hardcoded values if environment file not found
 */

// Load environment variables from config.env file
$envFile = __DIR__ . '/../../config.env';
if (file_exists($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos($line, '=') !== false && !str_starts_with($line, '#')) {
            list($key, $value) = explode('=', $line, 2);
            $_ENV[trim($key)] = trim($value);
        }
    }
}

// Database configuration - use environment variables with fallbacks
define('DB_HOST', $_ENV['DB_HOST'] ?? 'localhost');
define('DB_NAME', $_ENV['DB_NAME'] ?? 'sunca_bb_prod');
define('DB_USER', $_ENV['DB_USER'] ?? 'sunca_bb_user');
define('DB_PASS', $_ENV['DB_PASS'] ?? '');
?>
