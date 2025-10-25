<?php
/**
 * Centralized Error Handler for API Endpoints
 * Prevents information disclosure in production
 */

class APIErrorHandler {
    
    /**
     * Send standardized error response
     * @param int $httpCode HTTP status code
     * @param string $message User-friendly error message
     * @param string $logMessage Internal log message (not sent to client)
     */
    public static function sendError($httpCode, $message, $logMessage = null) {
        // Log internal error details (for debugging)
        if ($logMessage) {
            error_log("API Error [$httpCode]: $logMessage");
        }
        
        // Set HTTP status code
        http_response_code($httpCode);
        
        // Send standardized error response
        echo json_encode([
            'success' => false,
            'error' => $message,
            'timestamp' => date('Y-m-d H:i:s')
        ]);
        
        exit;
    }
    
    /**
     * Handle database errors
     */
    public static function handleDatabaseError($exception) {
        // Log full database error for debugging
        error_log("Database Error: " . $exception->getMessage());
        
        // Send generic error to client
        self::sendError(500, 'Database operation failed. Please try again.');
    }
    
    /**
     * Handle validation errors
     */
    public static function handleValidationError($errors) {
        $message = is_array($errors) ? implode('. ', $errors) : $errors;
        self::sendError(400, $message);
    }
    
    /**
     * Handle authentication errors
     */
    public static function handleAuthError($message = 'Authentication required') {
        self::sendError(401, $message);
    }
    
    /**
     * Handle authorization errors
     */
    public static function handleAuthzError($message = 'Insufficient permissions') {
        self::sendError(403, $message);
    }
    
    /**
     * Handle not found errors
     */
    public static function handleNotFoundError($message = 'Resource not found') {
        self::sendError(404, $message);
    }
    
    /**
     * Handle method not allowed errors
     */
    public static function handleMethodError($message = 'Method not allowed') {
        self::sendError(405, $message);
    }
    
    /**
     * Handle rate limiting errors
     */
    public static function handleRateLimitError($message = 'Too many requests. Please try again later.') {
        self::sendError(429, $message);
    }
    
    /**
     * Handle server errors
     */
    public static function handleServerError($message = 'Internal server error. Please try again.') {
        self::sendError(500, $message);
    }
    
    /**
     * Handle CSRF errors
     */
    public static function handleCSRFError($message = 'Request blocked: Invalid origin') {
        self::sendError(403, $message);
    }
    
    /**
     * Handle JSON parsing errors
     */
    public static function handleJSONError($message = 'Invalid request data') {
        self::sendError(400, $message);
    }
}
