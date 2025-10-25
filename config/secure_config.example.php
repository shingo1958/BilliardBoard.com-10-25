<?php
declare(strict_types=1);

/**
 * Secure Configuration Template
 * Copy this file to secure_config.php and fill in your actual values
 * NEVER commit secure_config.php to version control
 */

return [
    // Database Configuration
    'database' => [
        'host' => 'localhost',
        'name' => 'your_database_name',
        'user' => 'your_database_user',
        'password' => 'your_secure_database_password',
        'charset' => 'utf8mb4',
        'options' => [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    ],

    // Security Configuration
    'security' => [
        'api_secret_key' => 'your_very_long_random_secret_key_here',
        'session_secret' => 'another_random_session_secret',
        'csrf_token_expiry' => 3600, // 1 hour
        'session_lifetime' => 7200,  // 2 hours
        'max_login_attempts' => 5,
        'lockout_duration' => 900,   // 15 minutes
    ],

    // Application Configuration
    'app' => [
        'environment' => 'production', // development, staging, production
        'debug' => false,
        'url' => 'https://billiardboard.com',
        'timezone' => 'UTC',
    ],

    // CORS Configuration
    'cors' => [
        'allowed_origins' => [
            'https://billiardboard.com',
            'http://billiardboard.com'
        ],
        'allowed_headers' => [
            'Authorization',
            'Content-Type',
            'X-Requested-With'
        ],
        'allowed_methods' => [
            'GET',
            'POST',
            'OPTIONS'
        ],
    ],

    // Email Configuration (if needed)
    'email' => [
        'smtp_host' => 'smtp.your-provider.com',
        'smtp_port' => 587,
        'smtp_user' => 'your_email@domain.com',
        'smtp_password' => 'your_email_password',
        'from_email' => 'noreply@billiardboard.com',
        'from_name' => 'BilliardBoard.com',
    ],

    // Logging Configuration
    'logging' => [
        'enabled' => true,
        'level' => 'error', // debug, info, warning, error
        'file' => '/path/to/logs/app.log',
        'max_size' => 10485760, // 10MB
        'max_files' => 5,
    ],
];
