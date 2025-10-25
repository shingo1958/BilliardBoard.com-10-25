<?php
// Configure secure session cookies BEFORE starting session
ini_set('session.cookie_httponly', 1);        // Prevent XSS access to cookies
ini_set('session.cookie_secure', 1);           // Only send over HTTPS
ini_set('session.cookie_samesite', 'Strict');  // Prevent CSRF attacks

// Simple registration handler
session_start();

// No server-side form processing needed - using AJAX
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Join BilliardBoard - Registration</title>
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
        
        .register-minimal {
            max-width: 480px;
            width: 100%;
            background: var(--app-white);
            border-radius: 12px;
            padding: 40px;
            box-shadow: var(--app-shadow-lg);
            border: 1px solid var(--app-gray-200);
        }
        
        .register-minimal .form-header {
            text-align: center;
            margin-bottom: 32px;
        }
        
        .register-minimal .form-header h2 {
            color: var(--app-gray-800);
            font-size: 28px;
            font-weight: 700;
            margin-bottom: 8px;
        }
        
        .register-minimal .form-header p {
            color: var(--app-gray-600);
            font-size: 16px;
            margin: 0;
        }
        
        .register-minimal .form-group {
            margin-bottom: 24px;
        }
        
        .register-minimal .form-group label {
            display: block;
            margin-bottom: 8px;
            font-weight: 600;
            color: var(--app-gray-700);
            font-size: 14px;
        }
        
        .register-minimal .form-group input {
            width: 100%;
            padding: 12px 16px;
            border: 1px solid var(--app-gray-300);
            border-radius: 8px;
            font-size: 16px;
            transition: all 0.2s ease;
            background: var(--app-white);
            box-sizing: border-box;
        }
        
        .register-minimal .form-group input:focus {
            outline: none;
            border-color: var(--app-primary);
            box-shadow: 0 0 0 3px rgba(190, 52, 85, 0.1);
        }
        
        .register-minimal .form-group input::placeholder {
            color: var(--app-gray-400);
        }
        
        .register-minimal .checkbox-group {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            margin-bottom: 32px;
        }
        
        .register-minimal .checkbox-group input[type="checkbox"] {
            width: auto;
            margin: 0;
            margin-top: 2px;
            flex-shrink: 0;
        }
        
        .register-minimal .checkbox-group label {
            margin: 0;
            font-weight: 400;
            font-size: 14px;
            line-height: 1.5;
            color: var(--app-gray-700);
        }
        
        .register-minimal .submit-btn {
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
        
        .register-minimal .submit-btn:hover {
            background: var(--app-primary-dark);
            transform: translateY(-1px);
            box-shadow: var(--app-shadow-primary);
        }
        
        .register-minimal .submit-btn:disabled {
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
        
        .login-link {
            text-align: center;
            margin-top: 24px;
            padding-top: 24px;
            border-top: 1px solid var(--app-gray-200);
        }
        
        .login-link a {
            color: var(--app-primary);
            text-decoration: none;
            font-weight: 500;
        }
        
        .login-link a:hover {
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
            .register-minimal {
                padding: 24px;
                margin: 10px;
            }
            
            .register-minimal .form-header h2 {
                font-size: 24px;
            }
        }
    </style>
</head>
<body>
    <div class="register-minimal">
        <div class="form-header">
            <h2>Join BilliardBoard</h2>
            <p>Create your account to start competing</p>
        </div>
        
            <form method="POST" id="registrationForm">
                <div class="form-group">
                    <label for="firstName">First Name</label>
                    <input type="text" id="firstName" name="firstName" 
                           placeholder="Enter your first name" 
                           required>
                </div>
                
                <div class="form-group">
                    <label for="lastName">Last Name</label>
                    <input type="text" id="lastName" name="lastName" 
                           placeholder="Enter your last name" 
                           required>
                </div>
                
                <div class="form-group">
                    <label for="email">Email Address</label>
                    <input type="email" id="email" name="email" 
                           placeholder="Enter your email" 
                           required>
                </div>
                
                <div class="form-group">
                    <label for="password">Password</label>
                    <input type="password" id="password" name="password" 
                           placeholder="Create a password" 
                           required>
                </div>
                
                <div class="checkbox-group">
                    <input type="checkbox" id="ladderIntent" name="ladderIntent">
                    <label for="ladderIntent">I plan to join a competitive ladder</label>
                </div>
                
                <button type="submit" class="submit-btn" id="submitBtn">Create Account</button>
                
                <div class="loading" id="loading">
                    <div class="spinner"></div>
                    <span style="margin-left: 8px; color: var(--app-gray-600);">Creating your account...</span>
                </div>
            </form>
        
        <div class="login-link">
            Already have an account? <a href="login.php">Sign in here</a>
        </div>
    </div>

    <script>
        // Wait for DOM to be fully loaded
        document.addEventListener('DOMContentLoaded', function() {
            // Form submission handling
            const registrationForm = document.getElementById('registrationForm');
            if (!registrationForm) {
                // Form not found - this is normal if registration was successful
                console.log('Registration form not found - likely successful registration');
                return;
            }
            
            registrationForm.addEventListener('submit', function(e) {
                e.preventDefault(); // Prevent default form submission
                
                const submitBtn = document.getElementById('submitBtn');
                const loading = document.getElementById('loading');
                
                // Show loading state
                submitBtn.disabled = true;
                submitBtn.textContent = 'Creating Account...';
                loading.style.display = 'block';
                
                // Get form data
                const firstName = document.getElementById('firstName').value.trim();
                const lastName = document.getElementById('lastName').value.trim();
                const email = document.getElementById('email').value.trim();
                const password = document.getElementById('password').value;
                const ladderIntent = document.getElementById('ladderIntent').checked ? 1 : 0;
                
                // Basic client-side validation
                if (!firstName || !lastName || !email || !password) {
                    alert('Please fill in all required fields.');
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Create Account';
                    loading.style.display = 'none';
                    return;
                }
                
                if (password.length < 6) {
                    alert('Password must be at least 6 characters long.');
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Create Account';
                    loading.style.display = 'none';
                    return;
                }
                
                // Prepare data for API (combine firstName and lastName into fullName)
                const formData = {
                    fullName: firstName + ' ' + lastName,
                    email: email,
                    password: password,
                    ladder: ladderIntent ? 'welcome-zone' : 'welcome-zone' // Default to welcome-zone ladder
                };
                
                
                // Submit to API
                fetch('api/registration/register.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(formData)
                })
                .then(response => {
                    
                    if (response.ok) {
                        return response.json();
                    } else {
                        return response.json().then(errorData => {
                            throw new Error(errorData.error || `HTTP ${response.status}`);
                        });
                    }
                })
                .then(data => {
                    
                    if (data.success) {
                        // Show success message
                        alert('Registration successful! Redirecting to login...');
                        window.location.href = 'login.php';
                    } else {
                        // Show error message
                        alert('Registration failed: ' + (data.error || 'Unknown error'));
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Create Account';
                        loading.style.display = 'none';
                    }
                })
                .catch(error => {
                    alert('Registration failed: ' + error.message);
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Create Account';
                    loading.style.display = 'none';
                });
            });
        
            // Real-time password strength indicator (optional enhancement)
            const passwordField = document.getElementById('password');
            if (passwordField) {
                passwordField.addEventListener('input', function() {
            const password = this.value;
            const strength = getPasswordStrength(password);
            
                // You could add a visual strength indicator here
                console.log('Password strength:', strength);
            });
            }
        
            function getPasswordStrength(password) {
                let strength = 0;
                if (password.length >= 6) strength++;
                if (password.length >= 8) strength++;
                if (/[A-Z]/.test(password)) strength++;
                if (/[0-9]/.test(password)) strength++;
                if (/[^A-Za-z0-9]/.test(password)) strength++;
                return strength;
            }
        }); // End of DOMContentLoaded
    </script>
</body>
</html>