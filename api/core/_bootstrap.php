<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
$allowed = [
  'https://billiardboard.com',
  'http://billiardboard.com',
  'https://www.billiardboard.com',
  'http://www.billiardboard.com',
  'http://localhost',
  'http://127.0.0.1',
  'http://localhost:8080',
  'http://localhost:3000',
  'http://localhost:8000'
];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowed, true)) {
  header("Access-Control-Allow-Origin: $origin");
} else {
  // For development, allow localhost origins
  if (strpos($origin, 'localhost') !== false || strpos($origin, '127.0.0.1') !== false) {
    header("Access-Control-Allow-Origin: $origin");
  } else {
    header('Access-Control-Allow-Origin: https://billiardboard.com');
  }
}
header('Vary: Origin');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

// CSRF Protection - ENABLED
// Block requests from unauthorized origins to prevent CSRF attacks
$referer = $_SERVER['HTTP_REFERER'] ?? '';

// Allow requests without Origin/Referer (direct API calls, Postman, etc.)
$hasOrigin = !empty($origin);
$hasReferer = !empty($referer);

if ($hasOrigin || $hasReferer) {
    $isAllowedOrigin = false;
    
    // Check Origin header first
    if ($hasOrigin && in_array($origin, $allowed, true)) {
        $isAllowedOrigin = true;
    }
    
    // Check Referer header if Origin is not present or not allowed
    if (!$isAllowedOrigin && $hasReferer) {
        foreach ($allowed as $allowedOrigin) {
            if (strpos($referer, $allowedOrigin) === 0) {
                $isAllowedOrigin = true;
                break;
            }
        }
    }
    
    // Block requests from unauthorized origins
    if (!$isAllowedOrigin) {
        http_response_code(403);
        echo json_encode(['error' => 'Request blocked: Invalid origin']);
        exit;
    }
}

// Load database configuration
require_once __DIR__ . '/config.php';

// Load error handler
require_once __DIR__ . '/error_handler.php';

// Load rate limiter
require_once __DIR__ . '/rate_limiter.php';

// Database configuration
$DB_HOST = DB_HOST;
$DB_NAME = DB_NAME;
$DB_USER = DB_USER;
$DB_PASS = DB_PASS;


// AUTHENTICATION SYSTEM
// Protects API endpoints while allowing auth endpoints
// TEST: If you see this message, the file is being used

// Start session if not already started
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Get current file name to determine if authentication is needed
$currentFile = basename($_SERVER['PHP_SELF']);
$authFiles = ['login.php', 'logout.php', 'check.php', 'register.php', 'register-new.php'];

// Only apply authentication to non-auth endpoints
if (!in_array($currentFile, $authFiles)) {
    // Check if user is authenticated
    if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
        http_response_code(401);
        echo json_encode(['error' => 'Authentication required']);
        exit;
    }
}

try {
  $pdo = new PDO(
    "mysql:host=$DB_HOST;dbname=$DB_NAME;charset=utf8mb4",
    $DB_USER, $DB_PASS,
    [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]
  );
} catch (Throwable $e) {
  APIErrorHandler::handleDatabaseError($e);
}

// Rate limiting for all API endpoints (after database connection)
require_once __DIR__ . '/rate_limiter.php';
$rateLimiter = new RateLimiter($pdo);
$clientIP = $_SERVER['REMOTE_ADDR'] ?? 'unknown';

// Determine endpoint for rate limiting
$endpoint = 'api'; // Default endpoint
if (strpos($currentFile, 'challenges') !== false) {
    $endpoint = 'challenges';
} elseif (strpos($currentFile, 'matches') !== false) {
    $endpoint = 'matches';
} elseif (strpos($currentFile, 'players') !== false) {
    $endpoint = 'api';
}

$rateLimitResult = $rateLimiter->checkRateLimit($clientIP, $endpoint);
if (!$rateLimitResult['allowed']) {
    http_response_code(429);
    echo json_encode(['error' => $rateLimitResult['message']]);
    exit;
}

function json_input(): array {
  $raw = @file_get_contents('php://input');
  if (!$raw || $raw === '') return [];
  $j = json_decode($raw, true);
  return is_array($j) ? $j : [];
}

function ok($data): void { echo json_encode($data); }
function bad(int $code, string $msg): void { http_response_code($code); ok(['error'=>$msg]); }
