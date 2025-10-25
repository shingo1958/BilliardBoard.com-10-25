<?php
/**
 * Fixed Ladders API
 * Clean version that should work
 */
require_once __DIR__ . '/../core/_bootstrap.php';

header('Content-Type: application/json');

try {
    $input = json_decode(file_get_contents('php://input'), true);
    $action = $input['action'] ?? $_GET['action'] ?? '';
    
    // GET - List ladders
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $stmt = $pdo->query("
            SELECT id, name, slug, 
                   COALESCE(description, '') as description,
                   COALESCE(contact, '') as contact,
                   COALESCE(phone, '') as phone,
                   COALESCE(email, '') as email,
                   COALESCE(status, 'active') as status
            FROM ladders 
            ORDER BY name
        ");
        
        $ladders = $stmt->fetchAll();
        ok(['ladders' => $ladders]);
    }
    
    // POST - Create, Update, Delete ladders
    elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
        
        // CREATE ladder
        if ($action === 'create') {
            $name = trim($input['name'] ?? '');
            $description = trim($input['description'] ?? '');
            $contact = trim($input['contact'] ?? '');
            $phone = trim($input['phone'] ?? '');
            $email = trim($input['email'] ?? '');
            
            if (empty($name)) {
                http_response_code(400);
                echo json_encode(['error' => 'Ladder name is required']);
                exit;
            }
            
            // Generate slug from name
            $slug = strtolower(preg_replace('/[^a-zA-Z0-9]+/', '-', $name));
            $slug = trim($slug, '-');
            
            // Check if slug already exists
            $checkStmt = $pdo->prepare("SELECT id FROM ladders WHERE slug = ?");
            $checkStmt->execute([$slug]);
            if ($checkStmt->fetch()) {
                $slug .= '-' . time(); // Make unique
            }
            
            $stmt = $pdo->prepare("
                INSERT INTO ladders (name, slug, description, contact, phone, email, status, created_at, updated_at) 
                VALUES (?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())
            ");
            
            $stmt->execute([$name, $slug, $description, $contact, $phone, $email]);
            $ladderId = $pdo->lastInsertId();
            
            ok(['id' => $ladderId, 'message' => 'Ladder created successfully']);
        }
        
        // UPDATE ladder
        elseif ($action === 'update') {
            $id = intval($input['id'] ?? 0);
            $name = trim($input['name'] ?? '');
            $description = trim($input['description'] ?? '');
            $contact = trim($input['contact'] ?? '');
            $phone = trim($input['phone'] ?? '');
            $email = trim($input['email'] ?? '');
            
            if (!$id || empty($name)) {
                http_response_code(400);
                echo json_encode(['error' => 'Ladder ID and name are required']);
                exit;
            }
            
            $stmt = $pdo->prepare("
                UPDATE ladders 
                SET name = ?, description = ?, contact = ?, phone = ?, email = ?, updated_at = NOW()
                WHERE id = ?
            ");
            
            $stmt->execute([$name, $description, $contact, $phone, $email, $id]);
            
            ok(['message' => 'Ladder updated successfully']);
        }
        
        // DELETE ladder
        elseif ($action === 'delete') {
            $id = intval($input['id'] ?? 0);
            
            if (!$id) {
                http_response_code(400);
                echo json_encode(['error' => 'Ladder ID is required']);
                exit;
            }
            
            // Check if ladder has players
            $checkStmt = $pdo->prepare("SELECT COUNT(*) FROM players WHERE ladder_id = ?");
            $checkStmt->execute([$id]);
            $playerCount = $checkStmt->fetchColumn();
            
            if ($playerCount > 0) {
                http_response_code(400);
                echo json_encode(['error' => 'Cannot delete ladder with existing players']);
                exit;
            }
            
            $stmt = $pdo->prepare("DELETE FROM ladders WHERE id = ?");
            $stmt->execute([$id]);
            
            ok(['message' => 'Ladder deleted successfully']);
        }
        
        else {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid action']);
        }
    }
    
    else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
?>
