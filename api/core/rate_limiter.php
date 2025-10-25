<?php
/**
 * RateLimiter Class
 * Provides rate limiting functionality for API endpoints and login attempts.
 */
class RateLimiter {
    private $pdo;
    private $loginAttempts = 5; // Max login attempts
    private $loginBlockTime = 900; // 15 minutes (seconds)
    private $apiRequests = 100; // Max API requests per hour
    private $apiBlockTime = 300; // 5 minutes (seconds)
    private $challengeRequests = 20; // Max challenge requests per hour
    private $challengeBlockTime = 600; // 10 minutes (seconds)
    private $matchRequests = 20; // Max match requests per hour
    private $matchBlockTime = 600; // 10 minutes (seconds)

    public function __construct(PDO $pdo) {
        $this->pdo = $pdo;
    }

    /**
     * Checks if a request is allowed based on rate limits.
     * @param string $identifier IP address or user ID
     * @param string $endpoint 'login', 'api', 'challenges', 'matches'
     * @return array ['allowed' => bool, 'message' => string, 'remaining' => int]
     */
    public function checkRateLimit(string $identifier, string $endpoint): array {
        $maxAttempts = 0;
        $blockTime = 0;
        $resetTime = 3600; // Default reset time for API/Challenges/Matches (1 hour)

        switch ($endpoint) {
            case 'login':
                $maxAttempts = $this->loginAttempts;
                $blockTime = $this->loginBlockTime;
                $resetTime = 3600; // Reset login attempts after 1 hour
                break;
            case 'api':
                $maxAttempts = $this->apiRequests;
                $blockTime = $this->apiBlockTime;
                break;
            case 'challenges':
                $maxAttempts = $this->challengeRequests;
                $blockTime = $this->challengeBlockTime;
                break;
            case 'matches':
                $maxAttempts = $this->matchRequests;
                $blockTime = $this->matchBlockTime;
                break;
            default:
                return ['allowed' => true, 'remaining' => 999]; // No rate limit for unknown endpoints
        }

        try {
            $stmt = $this->pdo->prepare("
                SELECT request_count, last_request, blocked_until
                FROM rate_limits
                WHERE identifier = ? AND endpoint = ?
            ");
            $stmt->execute([$identifier, $endpoint]);
            $rateLimit = $stmt->fetch();

            $currentTime = time();
            $attempts = $rateLimit ? $rateLimit['request_count'] : 0;
            $lastRequestTime = $rateLimit ? strtotime($rateLimit['last_request']) : 0;
            $blockedUntilTime = $rateLimit ? strtotime($rateLimit['blocked_until']) : 0;

            // If currently blocked
            if ($blockedUntilTime > $currentTime) {
                $remainingTime = $blockedUntilTime - $currentTime;
                return [
                    'allowed' => false, 
                    'message' => "Too many requests. Please try again in " . ceil($remainingTime / 60) . " minutes.",
                    'remaining' => 0
                ];
            }

            // Reset attempts if reset time has passed
            if (($currentTime - $lastRequestTime) > $resetTime) {
                $attempts = 0;
            }

            $attempts++; // Increment attempt for current request

            // Check if max attempts exceeded
            if ($attempts > $maxAttempts) {
                $blockedUntil = date('Y-m-d H:i:s', $currentTime + $blockTime);
                $this->updateRateLimit($identifier, $endpoint, $attempts, $blockedUntil);
                return [
                    'allowed' => false, 
                    'message' => "Too many requests. You have been blocked for " . ceil($blockTime / 60) . " minutes.",
                    'remaining' => 0
                ];
            }

            // Update rate limit record
            $this->updateRateLimit($identifier, $endpoint, $attempts);

            return [
                'allowed' => true, 
                'message' => 'Request allowed',
                'remaining' => $maxAttempts - $attempts
            ];

        } catch (Exception $e) {
            // If database error, allow request but log error
            error_log("RateLimiter error: " . $e->getMessage());
            return ['allowed' => true, 'message' => 'Rate limit check failed', 'remaining' => 999];
        }
    }

    /**
     * Records a successful action, resetting rate limit attempts.
     * @param string $identifier IP address or user ID
     * @param string $endpoint 'login', 'api', 'challenges', 'matches'
     */
    public function recordSuccess(string $identifier, string $endpoint): void {
        try {
            $stmt = $this->pdo->prepare("DELETE FROM rate_limits WHERE identifier = ? AND endpoint = ?");
            $stmt->execute([$identifier, $endpoint]);
        } catch (Exception $e) {
            error_log("RateLimiter recordSuccess error: " . $e->getMessage());
        }
    }

    private function updateRateLimit(string $identifier, string $endpoint, int $attempts, ?string $blockedUntil = null): void {
        try {
            $stmt = $this->pdo->prepare("
                INSERT INTO rate_limits (identifier, endpoint, request_count, last_request, blocked_until, created_at)
                VALUES (?, ?, ?, NOW(), ?, NOW())
                ON DUPLICATE KEY UPDATE
                    request_count = VALUES(request_count),
                    last_request = NOW(),
                    blocked_until = VALUES(blocked_until)
            ");
            $stmt->execute([$identifier, $endpoint, $attempts, $blockedUntil]);
        } catch (Exception $e) {
            error_log("RateLimiter updateRateLimit error: " . $e->getMessage());
        }
    }

    /**
     * Cleans up old rate limit records.
     */
    public function cleanupOldRecords(): void {
        try {
            $threshold = date('Y-m-d H:i:s', time() - (24 * 3600)); // Records older than 24 hours
            $stmt = $this->pdo->prepare("DELETE FROM rate_limits WHERE last_request < ? AND blocked_until IS NULL");
            $stmt->execute([$threshold]);
        } catch (Exception $e) {
            error_log("RateLimiter cleanup error: " . $e->getMessage());
        }
    }
}