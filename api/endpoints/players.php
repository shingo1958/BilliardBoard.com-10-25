<?php
/**
 * Fixed Players API
 * Clean version that should work
 */
require_once __DIR__ . '/../core/_bootstrap.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $ladder = $_GET['ladder'] ?? 'all';
        $status = $_GET['status'] ?? 'all';
        
        if ($ladder === 'all') {
            // Get all players from all ladders
            $stmt = $pdo->query("
                SELECT p.id, p.name, p.email, p.phone, p.rank, p.wins_m, p.losses_m, p.forfeits, p.points, p.matches, p.created_at, p.updated_at, p.status, p.notes,
                       l.name as ladder_name, l.slug as ladder_slug
                FROM players p 
                LEFT JOIN ladders l ON p.ladder_id = l.id 
                ORDER BY l.name, p.rank ASC, p.points DESC
            ");
        } else {
            // Get players from specific ladder
            $stmt = $pdo->prepare("
                SELECT p.id, p.name, p.email, p.phone, p.rank, p.wins_m, p.losses_m, p.forfeits, p.points, p.matches, p.created_at, p.updated_at, p.status, p.notes,
                       l.name as ladder_name, l.slug as ladder_slug
                FROM players p 
                LEFT JOIN ladders l ON p.ladder_id = l.id 
                WHERE l.slug = ?
                ORDER BY p.rank ASC, p.points DESC
            ");
            $stmt->execute([$ladder]);
        }
        
        $players = $stmt->fetchAll();
        
        // Add ladder field for frontend compatibility
        foreach ($players as &$player) {
            $player['ladder'] = $player['ladder_slug']; // Add ladder field for frontend
        }
        
        // Return in format expected by admin.php
        ok(['players' => $players]);
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Handle player management operations (add, update, delete)
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!$input) {
            APIErrorHandler::handleJSONError();
        }
        
        $operation = $input['op'] ?? '';
        
        switch ($operation) {
            case 'delete':
                // Delete player
                if (empty($input['id'])) {
                    APIErrorHandler::handleValidationError('Player ID is required for deletion');
                }
                
                $playerId = (int)$input['id'];
                
                // Check if player has any pending challenges
                $challengeCheck = $pdo->prepare("
                    SELECT COUNT(*) as count FROM challenges 
                    WHERE (challenger_id = ? OR defender_id = ?) 
                    AND status = 'pending'
                ");
                $challengeCheck->execute([$playerId, $playerId]);
                $challengeCount = $challengeCheck->fetch()['count'];
                
                if ($challengeCount > 0) {
                    APIErrorHandler::handleValidationError('Cannot delete player with pending challenges');
                }
                
                // Delete player
                $deleteStmt = $pdo->prepare("DELETE FROM players WHERE id = ?");
                $deleteResult = $deleteStmt->execute([$playerId]);
                
                if ($deleteResult && $deleteStmt->rowCount() > 0) {
                    echo json_encode(['success' => true, 'message' => 'Player deleted successfully']);
                } else {
                    APIErrorHandler::handleNotFoundError('Player not found');
                }
                break;
                
            case 'add':
                // Add new player (admin functionality)
                $requiredFields = ['name', 'email'];
                foreach ($requiredFields as $field) {
                    if (empty($input[$field])) {
                        APIErrorHandler::handleValidationError(ucfirst($field) . ' is required');
                    }
                }
                
                $name = trim($input['name']);
                $email = trim($input['email']);
                $phone = trim($input['phone'] ?? '');
                $password = $input['password'] ?? '';
                
                // Enhanced input validation
                $errors = [];
                
                // Validate name
                if (strlen($name) < 2 || strlen($name) > 120) {
                    $errors[] = 'Name must be between 2 and 120 characters';
                }
                if (!preg_match('/^[a-zA-Z\s\-\'\.]+$/', $name)) {
                    $errors[] = 'Name contains invalid characters';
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
                
                // Validate password (if provided)
                if (!empty($password)) {
                    if (strlen($password) < 6) {
                        $errors[] = 'Password must be at least 6 characters';
                    }
                    if (strlen($password) > 255) {
                        $errors[] = 'Password is too long';
                    }
                }
                
                // Return validation errors
                if (!empty($errors)) {
                    APIErrorHandler::handleValidationError($errors);
                }
                
                // Sanitize inputs for XSS prevention
                $name = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
                $email = htmlspecialchars($email, ENT_QUOTES, 'UTF-8');
                $phone = htmlspecialchars($phone, ENT_QUOTES, 'UTF-8');
                
                // Handle ladder - can be ladder_id (int) or ladder (slug)
                $ladderId = null;
                if (!empty($input['ladder_id'])) {
                    $ladderId = (int)$input['ladder_id'];
                } elseif (!empty($input['ladder'])) {
                    // Convert ladder slug to ladder_id
                    $ladderSlug = trim($input['ladder']);
                    $ladderStmt = $pdo->prepare("SELECT id FROM ladders WHERE slug = ?");
                    $ladderStmt->execute([$ladderSlug]);
                    $ladder = $ladderStmt->fetch();
                    
                    if (!$ladder) {
                        APIErrorHandler::handleNotFoundError('Ladder not found: ' . $ladderSlug);
                    }
                    $ladderId = $ladder['id'];
                } else {
                    APIErrorHandler::handleValidationError('Ladder is required');
                }
                
                // Hash password if provided
                $hashedPassword = !empty($password) ? password_hash($password, PASSWORD_DEFAULT) : '';
                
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
                
                $insertResult = $insertStmt->execute([$ladderId, $name, $email, $phone, $hashedPassword]);
                
                if ($insertResult) {
                    $playerId = $pdo->lastInsertId();
                    echo json_encode([
                        'success' => true, 
                        'message' => 'Player added successfully',
                        'player_id' => $playerId
                    ]);
                } else {
                    APIErrorHandler::handleServerError('Failed to add player');
                }
                break;
                
            case 'update':
                // Update player
                if (empty($input['id'])) {
                    APIErrorHandler::handleValidationError('Player ID is required for update');
                }
                
                $playerId = (int)$input['id'];
                $name = trim($input['name'] ?? '');
                $email = trim($input['email'] ?? '');
                $phone = trim($input['phone'] ?? '');
                $ladderId = (int)($input['ladder_id'] ?? 0);
                
                // Build update query dynamically
                $updateFields = [];
                $updateValues = [];
                
                if (!empty($name)) {
                    $updateFields[] = "name = ?";
                    $updateValues[] = $name;
                }
                if (!empty($email)) {
                    $updateFields[] = "email = ?";
                    $updateValues[] = $email;
                }
                if (!empty($phone)) {
                    $updateFields[] = "phone = ?";
                    $updateValues[] = $phone;
                }
                if ($ladderId > 0) {
                    $updateFields[] = "ladder_id = ?";
                    $updateValues[] = $ladderId;
                }
                
                if (empty($updateFields)) {
                    APIErrorHandler::handleValidationError('No fields to update');
                }
                
                $updateFields[] = "updated_at = NOW()";
                $updateValues[] = $playerId;
                
                $updateStmt = $pdo->prepare("UPDATE players SET " . implode(', ', $updateFields) . " WHERE id = ?");
                $updateResult = $updateStmt->execute($updateValues);
                
                if ($updateResult && $updateStmt->rowCount() > 0) {
                    echo json_encode(['success' => true, 'message' => 'Player updated successfully']);
                } else {
                    APIErrorHandler::handleNotFoundError('Player not found or no changes made');
                }
                break;
                
            default:
                APIErrorHandler::handleValidationError('Invalid operation');
                break;
        }
        
    } catch (Exception $e) {
        APIErrorHandler::handleDatabaseError($e);
    }
} else {
    APIErrorHandler::handleMethodError();
}
?>
