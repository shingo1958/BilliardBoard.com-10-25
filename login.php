<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login - BilliardBoard</title>
    <link rel="stylesheet" href="css/app.css">
    <style>
        body {
            background: var(--app-gray-50);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        
        .login-minimal {
            max-width: 480px;
            width: 100%;
            background: var(--app-white);
            border-radius: 12px;
            padding: 40px;
            box-shadow: var(--app-shadow-lg);
            border: 1px solid var(--app-gray-200);
        }
        
        .login-minimal .form-header {
            text-align: center;
            margin-bottom: 32px;
        }
        
        .login-minimal .form-header h2 {
            color: var(--app-gray-800);
            font-size: 28px;
            font-weight: 700;
            margin-bottom: 8px;
        }
        
        .login-minimal .form-header p {
            color: var(--app-gray-600);
            font-size: 16px;
            margin: 0;
        }
        
        .login-minimal .form-group {
            margin-bottom: 24px;
        }
        
        .login-minimal .form-group label {
            display: block;
            margin-bottom: 8px;
            font-weight: 600;
            color: var(--app-gray-700);
            font-size: 14px;
        }
        
        .login-minimal .form-group input {
            width: 100%;
            padding: 12px 16px;
            border: 1px solid var(--app-gray-300);
            border-radius: 8px;
            font-size: 16px;
            transition: all 0.2s ease;
            background: var(--app-white);
            box-sizing: border-box;
        }
        
        .login-minimal .form-group input:focus {
            outline: none;
            border-color: var(--app-primary);
            box-shadow: 0 0 0 3px rgba(190, 52, 85, 0.1);
        }
        
        .login-minimal .form-group input::placeholder {
            color: var(--app-gray-400);
        }
        
        .login-minimal .submit-btn {
            width: 100%;
            padding: 14px 24px;
            background: var(--app-primary);
            color: var(--app-white);
            border: none;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
        }
        
        .login-minimal .submit-btn:hover {
            background: var(--app-primary-dark);
            transform: translateY(-1px);
            box-shadow: var(--app-shadow-primary);
        }
        
        .login-minimal .submit-btn:disabled {
            background: var(--app-gray-400);
            cursor: not-allowed;
            transform: none;
            box-shadow: none;
        }
        
        .error-message {
            background: #fef2f2;
            color: #dc2626;
            padding: 12px 16px;
            border-radius: 8px;
            margin-bottom: 24px;
            font-size: 14px;
            border: 1px solid #fecaca;
        }
        
        .success-message {
            background: #f0fdf4;
            color: #166534;
            padding: 12px 16px;
            border-radius: 8px;
            margin-bottom: 24px;
            font-size: 14px;
            border: 1px solid #bbf7d0;
        }
        
        .demo-section {
            margin-top: 32px;
            padding-top: 24px;
            border-top: 1px solid var(--app-gray-200);
        }
        
        .demo-section p {
            text-align: center;
            color: var(--app-gray-600);
            margin-bottom: 16px;
            font-size: 14px;
        }
        
        .demo-btn {
            width: 100%;
            padding: 14px 24px;
            background: var(--app-success);
            color: var(--app-white);
            border: none;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
        }
        
        .demo-btn:hover {
            background: #047857;
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(5, 150, 105, 0.3);
        }
        
        .demo-btn:disabled {
            background: var(--app-gray-400);
            cursor: not-allowed;
            transform: none;
            box-shadow: none;
        }
        
        .demo-note {
            text-align: center;
            color: var(--app-gray-400);
            margin-top: 12px;
            font-size: 12px;
        }
        
        .register-link {
            text-align: center;
            margin-top: 24px;
            padding-top: 24px;
            border-top: 1px solid var(--app-gray-200);
        }
        
        .register-link a {
            color: var(--app-primary);
            text-decoration: none;
            font-weight: 500;
        }
        
        .register-link a:hover {
            color: var(--app-primary-dark);
            text-decoration: underline;
        }
        
        .loading {
            display: none;
            text-align: center;
            margin-top: 16px;
        }
        
        .loading .spinner {
            display: inline-block;
            width: 20px;
            height: 20px;
            border: 2px solid var(--app-gray-300);
            border-radius: 50%;
            border-top-color: var(--app-primary);
            animation: spin 1s ease-in-out infinite;
        }
        
        @keyframes spin {
            to { transform: rotate(360deg); }
        }
        
        /* Responsive Design */
        @media (max-width: 480px) {
            .login-minimal {
                padding: 24px;
                margin: 10px;
            }
            
            .login-minimal .form-header h2 {
                font-size: 24px;
            }
        }
    </style>
</head>
<body>
    <div class="login-minimal">
        <div class="form-header">
            <h2>Welcome Back</h2>
            <p>Sign in to your BilliardBoard account</p>
        </div>
        
        <div class="error-message" id="errorMessage" style="display: none;"></div>
        <div class="success-message" id="successMessage" style="display: none;"></div>
        
        <form id="loginForm">
            <div class="form-group">
                <label for="email">Email Address</label>
                <input type="email" id="email" name="email" 
                       placeholder="Enter your email" 
                       required>
            </div>
            
            <div class="form-group">
                <label for="password">Password</label>
                <input type="password" id="password" name="password" 
                       placeholder="Enter your password" 
                       required>
            </div>
            
            <button type="submit" class="submit-btn" id="loginButton">Sign In</button>
            
            <div class="loading" id="loading">
                <div class="spinner"></div>
                <span style="margin-left: 8px; color: var(--app-gray-600);">Signing you in...</span>
            </div>
        </form>
        
        <div class="demo-section">
            <p>Want to try the system first?</p>
            <button type="button" class="demo-btn" id="demoButton">Try Demo</button>
            <div class="demo-note">Experience the system with sample data</div>
        </div>
        
        <div class="register-link">
            Don't have an account? <a href="register.php">Create one here</a>
        </div>
    </div>

    <script>
        function showError(message) {
            const errorDiv = document.getElementById('errorMessage');
            const successDiv = document.getElementById('successMessage');
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
            successDiv.style.display = 'none';
        }
        
        function showSuccess(message) {
            const successDiv = document.getElementById('successMessage');
            const errorDiv = document.getElementById('errorMessage');
            successDiv.textContent = message;
            successDiv.style.display = 'block';
            errorDiv.style.display = 'none';
        }
        
        function hideMessages() {
            document.getElementById('errorMessage').style.display = 'none';
            document.getElementById('successMessage').style.display = 'none';
        }
        
        // Check for URL parameters on page load
        document.addEventListener('DOMContentLoaded', function() {
            const urlParams = new URLSearchParams(window.location.search);
            const message = urlParams.get('message');
            const text = urlParams.get('text');
            
            if (message === 'success' && text) {
                showSuccess(text);
            } else if (message === 'error' && text) {
                showError(text);
            }
        });
        
        // Login form submission
        document.getElementById('loginForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(e.target);
            const data = Object.fromEntries(formData);
            
            // Basic validation
            if (!data.email || !data.password) {
                showError('Please fill in all fields.');
                return;
            }
            
            // Show loading state
            const button = document.getElementById('loginButton');
            const loading = document.getElementById('loading');
            button.disabled = true;
            button.textContent = 'Signing In...';
            loading.style.display = 'block';
            hideMessages();
            
            try {
                const response = await fetch('api/auth/login.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(data)
                });
                
                const result = await response.json();
                
                if (response.ok && result.success) {
                    showSuccess('Login successful! Redirecting...');
                    // Redirect based on user role
                    setTimeout(() => {
                        if (result.user && result.user.role === 'player') {
                            window.location.href = 'player-dashboard.php';
                        } else {
                            window.location.href = 'admin.php';
                        }
                    }, 300);
                } else {
                    showError(result.error || 'Login failed. Please try again.');
                }
            } catch (error) {
                console.error('Login error:', error);
                showError('An unexpected error occurred. Please try again.');
            } finally {
                button.disabled = false;
                button.textContent = 'Sign In';
                loading.style.display = 'none';
            }
        });
        
        // Demo button handler
        document.getElementById('demoButton').addEventListener('click', async () => {
            const button = document.getElementById('demoButton');
            button.disabled = true;
            button.textContent = 'Loading Demo...';
            hideMessages();
            
            try {
                const response = await fetch('api/auth/login.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        email: 'guest_player@billiardboard.com',
                        password: 'guest123'
                    })
                });
                
                const result = await response.json();
                
                if (response.ok) {
                    showSuccess('Demo login successful! Redirecting...');
                    setTimeout(() => {
                        // Demo user is a guest, so redirect to guest dashboard
                        window.location.href = 'guest-dashboard.php';
                    }, 300);
                } else {
                    showError(result.error || 'Demo login failed. Please try again.');
                }
            } catch (error) {
                console.error('Demo login error:', error);
                showError('Demo login failed. Please try again.');
            } finally {
                button.disabled = false;
                button.textContent = 'Try Demo';
            }
        });
    </script>
</body>
</html>