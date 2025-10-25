<?php
/**
 * New Challenges API - Bypass caching issues
 * Handles both GET and POST requests for challenges
 */
require_once __DIR__ . '/../core/_bootstrap.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $ladder = $_GET['ladder'] ?? 'all';
        
        if ($ladder === 'all') {
            $stmt = $pdo->query("
                SELECT c.*, 
                       p1.name as challenger_name,
                       p2.name as defender_name,
                       l.name as ladder_name
                FROM challenges c
                LEFT JOIN players p1 ON c.challenger_id = p1.id
                LEFT JOIN players p2 ON c.defender_id = p2.id
                LEFT JOIN ladders l ON c.ladder_id = l.id
                ORDER BY c.created_at DESC
            ");
        } else {
            $stmt = $pdo->prepare("
                SELECT c.*, 
                       p1.name as challenger_name,
                       p2.name as defender_name,
                       l.name as ladder_name
                FROM challenges c
                LEFT JOIN players p1 ON c.challenger_id = p1.id
                LEFT JOIN players p2 ON c.defender_id = p2.id
                LEFT JOIN ladders l ON c.ladder_id = l.id
                WHERE l.slug = ?
                ORDER BY c.created_at DESC
            ");
            $stmt->execute([$ladder]);
        }
        
        $challenges = $stmt->fetchAll();
        
        // Format challenges data to match frontend expectations
        $formatted = [];
        foreach ($challenges as $challenge) {
            $formatted[] = [
                'id' => $challenge['id'],
                'ladder_id' => $challenge['ladder_id'],
                'challenger_id' => $challenge['challenger_id'],
                'defender_id' => $challenge['defender_id'],
                'challengerRid' => $challenge['challenger_id'],
                'defenderRid' => $challenge['defender_id'],
                'challenger_name' => $challenge['challenger_name'],
                'defender_name' => $challenge['defender_name'],
                'status' => $challenge['status'],
                'created_at' => $challenge['created_at'],
                'createdAtISO' => $challenge['created_at'],
                'scheduled_at' => $challenge['scheduled_at'],
                'scheduledAt' => $challenge['scheduled_at'],
                'ladder_name' => $challenge['ladder_name'],
                'org' => $challenge['ladder_name'],
                '_org' => $challenge['ladder_name']
            ];
        }
        
        ok(['challenges' => $formatted]);
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Handle challenge operations (create, update, cancel, forfeit)
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!$input) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid JSON data']);
            exit;
        }
        
        $operation = $input['op'] ?? '';
        
        switch ($operation) {
            case 'create':
                // Create new challenge
                $challengerId = (int)($input['challenger_id'] ?? 0);
                $defenderId = (int)($input['defender_id'] ?? 0);
                $ladderSlug = $input['ladder'] ?? '';
                $scheduledAt = $input['scheduled_at'] ?? null;
                
                // Validate required fields
                if (!$challengerId || !$defenderId || !$ladderSlug) {
                    http_response_code(400);
                    echo json_encode(['error' => 'challenger_id, defender_id, and ladder are required']);
                    exit;
                }
                
                // Get ladder ID from slug
                $ladderStmt = $pdo->prepare("SELECT id FROM ladders WHERE slug = ?");
                $ladderStmt->execute([$ladderSlug]);
                $ladder = $ladderStmt->fetch();
                
                if (!$ladder) {
                    http_response_code(400);
                    echo json_encode(['error' => 'Ladder not found: ' . $ladderSlug]);
                    exit;
                }
                
                $ladderId = $ladder['id'];
                
                // Validate that both players exist and are in the same ladder
                $playerCheck = $pdo->prepare("
                    SELECT COUNT(*) as count FROM players 
                    WHERE id IN (?, ?) AND ladder_id = ? AND status = 'active'
                ");
                $playerCheck->execute([$challengerId, $defenderId, $ladderId]);
                $playerCount = $playerCheck->fetch()['count'];
                
                if ($playerCount !== 2) {
                    http_response_code(400);
                    echo json_encode(['error' => 'Both players must exist and be active in the same ladder']);
                    exit;
                }
                
                // Check if either player already has a pending challenge
                $pendingCheck = $pdo->prepare("
                    SELECT COUNT(*) as count FROM challenges 
                    WHERE (challenger_id = ? OR defender_id = ? OR challenger_id = ? OR defender_id = ?) 
                    AND status = 'pending'
                ");
                $pendingCheck->execute([$challengerId, $challengerId, $defenderId, $defenderId]);
                $pendingCount = $pendingCheck->fetch()['count'];
                
                if ($pendingCount > 0) {
                    http_response_code(400);
                    echo json_encode(['error' => 'One or both players already have a pending challenge']);
                    exit;
                }
                
                // Create challenge
                $insertStmt = $pdo->prepare("
                    INSERT INTO challenges (ladder_id, challenger_id, defender_id, status, created_at, scheduled_at) 
                    VALUES (?, ?, ?, 'pending', NOW(), ?)
                ");
                
                $insertResult = $insertStmt->execute([$ladderId, $challengerId, $defenderId, $scheduledAt]);
                
                if ($insertResult) {
                    $challengeId = $pdo->lastInsertId();
                    echo json_encode([
                        'success' => true, 
                        'message' => 'NEW API - Challenge created successfully!',
                        'challenge_id' => $challengeId,
                        'api_version' => 'NEW-CHALLENGES-API'
                    ]);
                } else {
                    http_response_code(500);
                    echo json_encode(['error' => 'Failed to create challenge']);
                }
                break;
                
            case 'update':
                // Update challenge (cancel, forfeit, etc.)
                if (empty($input['id'])) {
                    http_response_code(400);
                    echo json_encode(['error' => 'Challenge ID is required for update']);
                    exit;
                }
                
                $challengeId = (int)$input['id'];
                $status = $input['status'] ?? '';
                $scheduledAt = $input['scheduled_at'] ?? null;
                
                // TEST: Log forfeit request details
                error_log("=== FORFEIT API TEST ===");
                error_log("Challenge ID: " . $challengeId);
                error_log("Status: " . $status);
                error_log("Full input: " . json_encode($input));
                
                // Validate status
                $validStatuses = ['pending', 'scheduled', 'completed', 'cancelled'];
                if (!in_array($status, $validStatuses)) {
                    http_response_code(400);
                    echo json_encode(['error' => 'Invalid status. Must be one of: ' . implode(', ', $validStatuses)]);
                    exit;
                }
                
                // Build update query
                $updateFields = ["status = ?"];
                $updateValues = [$status];
                
                if ($scheduledAt !== null) {
                    $updateFields[] = "scheduled_at = ?";
                    $updateValues[] = $scheduledAt;
                }
                
                $updateFields[] = "updated_at = NOW()";
                $updateValues[] = $challengeId;
                
                $updateStmt = $pdo->prepare("UPDATE challenges SET " . implode(', ', $updateFields) . " WHERE id = ?");
                $updateResult = $updateStmt->execute($updateValues);
                
                // TEST: Log the update result
                error_log("Update query executed: " . ($updateResult ? 'SUCCESS' : 'FAILED'));
                error_log("Rows affected: " . $updateStmt->rowCount());
                
                if ($updateResult && $updateStmt->rowCount() > 0) {
                    error_log("=== FORFEIT API SUCCESS ===");
                    echo json_encode(['success' => true, 'message' => 'Challenge updated successfully']);
                } else {
                    error_log("=== FORFEIT API FAILED ===");
                    http_response_code(404);
                    echo json_encode(['error' => 'Challenge not found or no changes made']);
                }
                break;
                
            default:
                http_response_code(400);
                echo json_encode(['error' => 'Invalid operation']);
                break;
        }
        
    } catch (Exception $e) {
        error_log("NEW Challenges API error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
} else {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
}
?>
