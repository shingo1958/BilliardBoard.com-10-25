<?php
require_once __DIR__ . '/../core/_bootstrap.php';

header('Content-Type: application/json');

try {
    $input = json_decode(file_get_contents('php://input'), true);
    $op = $input['op'] ?? $_GET['op'] ?? '';
    
    // GET - List matches
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $ladder = $_GET['ladder'] ?? '';
        
        if ($ladder === 'all') {
            // Get all matches across all ladders
            $stmt = $pdo->prepare("
                SELECT m.*, 
                       l.name as ladder_name, l.slug as ladder_slug,
                       w.name as winner_name, w.email as winner_email,
                       los.name as loser_name, los.email as loser_email,
                       c.challenger_id, c.defender_id,
                       ch.name as challenger_name, ch.email as challenger_email,
                       d.name as defender_name, d.email as defender_email
                FROM matches m
                JOIN ladders l ON m.ladder_id = l.id
                JOIN players w ON m.winner_id = w.id
                JOIN players los ON m.loser_id = los.id
                LEFT JOIN challenges c ON m.challenge_id = c.id
                LEFT JOIN players ch ON c.challenger_id = ch.id
                LEFT JOIN players d ON c.defender_id = d.id
                ORDER BY m.created_at DESC
            ");
            $stmt->execute();
        } else {
            // Get matches for specific ladder
            $ladderId = null;
            if ($ladder !== '') {
                $ladderStmt = $pdo->prepare("SELECT id FROM ladders WHERE slug = ?");
                $ladderStmt->execute([$ladder]);
                $ladderId = $ladderStmt->fetchColumn();
            }
            
            if ($ladderId) {
                $stmt = $pdo->prepare("
                    SELECT m.*, 
                           l.name as ladder_name, l.slug as ladder_slug,
                           w.name as winner_name, w.email as winner_email,
                           los.name as loser_name, los.email as loser_email,
                           c.challenger_id, c.defender_id,
                           ch.name as challenger_name, ch.email as challenger_email,
                           d.name as defender_name, d.email as defender_email
                    FROM matches m
                    JOIN ladders l ON m.ladder_id = l.id
                    JOIN players w ON m.winner_id = w.id
                    JOIN players los ON m.loser_id = los.id
                    LEFT JOIN challenges c ON m.challenge_id = c.id
                    LEFT JOIN players ch ON c.challenger_id = ch.id
                    LEFT JOIN players d ON c.defender_id = d.id
                    WHERE m.ladder_id = ?
                    ORDER BY m.created_at DESC
                ");
                $stmt->execute([$ladderId]);
            } else {
                $stmt = $pdo->prepare("SELECT 1 WHERE 0"); // Return empty result
                $stmt->execute();
            }
        }
        
        $matches = $stmt->fetchAll();
        
        // Debug: Log the first match to see what fields are available
        if (!empty($matches)) {
        }
        
        // Format for frontend compatibility
        $formatted = [];
        foreach ($matches as $match) {
            $formatted[] = [
                'id' => $match['id'],
                'ladder_id' => $match['ladder_id'],
                'ladder_name' => $match['ladder_name'],
                'ladder_slug' => $match['ladder_slug'],
                'winner_id' => $match['winner_id'],
                'winner_name' => $match['winner_name'],
                'winner_email' => $match['winner_email'],
                'loser_id' => $match['loser_id'],
                'loser_name' => $match['loser_name'],
                'loser_email' => $match['loser_email'],
                'result' => $match['result'],
                'completed_at' => $match['completed_at'],
                'completedAt' => $match['completed_at'], // Add completedAt for frontend
                'challenger_score' => $match['challenger_score'],
                'defender_score' => $match['defender_score'],
                'challenge_id' => $match['challenge_id'],
                // Use original challenger and defender from challenge
                'challenger_id' => $match['challenger_id'],
                'challenger_name' => $match['challenger_name'],
                'challenger_email' => $match['challenger_email'],
                'defender_id' => $match['defender_id'],
                'defender_name' => $match['defender_name'],
                'defender_email' => $match['defender_email'],
                'challengerRid' => $match['challenger_id'],
                'defenderRid' => $match['defender_id'],
                'winner' => ($match['winner_id'] == $match['challenger_id']) ? 'C' : 'D',
                'winnerName' => $match['winner_name'],
                'org' => $match['ladder_name'],
                '_org' => $match['ladder_name'], // Add _org field for frontend compatibility
                'recordedAtISO' => (!empty($match['created_at']) && $match['created_at'] !== '0000-00-00 00:00:00') ? $match['created_at'] : $match['completed_at'], // Use created_at if valid, fallback to completed_at
                'created_at' => (!empty($match['created_at']) && $match['created_at'] !== '0000-00-00 00:00:00') ? $match['created_at'] : $match['completed_at'] // When the match record was created
            ];
        }
        
        // Debug: Log the first formatted match
        if (!empty($formatted)) {
        }
        
        echo json_encode(['matches' => $formatted]);
        exit;
    }
    
    // POST - Create matches (record match results)
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        
        // CREATE (Record match result)
        if ($op === 'create') {
            $challengeId = intval($input['challenge_id'] ?? 0);
            $winnerId = intval($input['winner_id'] ?? 0);
            $isForfeit = (bool)($input['is_forfeit'] ?? false);
            $completedAt = $input['completed_at'] ?? date('Y-m-d H:i:s');
            $challengerScore = intval($input['challenger_score'] ?? 0);
            $defenderScore = intval($input['defender_score'] ?? 0);
            
            // Enhanced input validation
            $errors = [];
            
            // Validate challenge ID
            if ($challengeId <= 0) {
                $errors[] = 'Invalid challenge ID';
            }
            
            // Validate winner ID
            if ($winnerId <= 0) {
                $errors[] = 'Invalid winner ID';
            }
            
            // Validate scores (must be non-negative)
            if ($challengerScore < 0 || $challengerScore > 999) {
                $errors[] = 'Challenger score must be between 0 and 999';
            }
            if ($defenderScore < 0 || $defenderScore > 999) {
                $errors[] = 'Defender score must be between 0 and 999';
            }
            
            // Validate and normalize completion date format
            if (!empty($completedAt)) {
                // Try different date formats
                $dateTime = null;
                $formats = ['Y-m-d H:i:s', 'Y-m-d', 'Y-m-d\TH:i:s', 'Y-m-d\TH:i:s.v\Z'];
                
                foreach ($formats as $format) {
                    $dateTime = DateTime::createFromFormat($format, $completedAt);
                    if ($dateTime && $dateTime->format($format) === $completedAt) {
                        break;
                    }
                }
                
                if (!$dateTime) {
                    $errors[] = 'Invalid completion date format';
                } else {
                    // Normalize to Y-m-d H:i:s format
                    $completedAt = $dateTime->format('Y-m-d H:i:s');
                }
            }
            
            // Return validation errors
            if (!empty($errors)) {
                http_response_code(400);
                echo json_encode(['error' => implode('. ', $errors)]);
                exit;
            }
            
            if (!$challengeId || !$winnerId) {
                http_response_code(400);
                echo json_encode(['error' => 'Missing required fields']);
                exit;
            }
            
            // Get challenge details
            $challengeStmt = $pdo->prepare("
                SELECT c.*, l.id as ladder_id
                FROM challenges c
                JOIN ladders l ON c.ladder_id = l.id
                WHERE c.id = ? AND c.status IN ('pending', 'scheduled')
            ");
            $challengeStmt->execute([$challengeId]);
            $challenge = $challengeStmt->fetch();
            
            if (!$challenge) {
                http_response_code(404);
                echo json_encode(['error' => 'Challenge not found or not ready for recording']);
                exit;
            }
            
            // Validate winner is one of the players
            if ($winnerId != $challenge['challenger_id'] && $winnerId != $challenge['defender_id']) {
                http_response_code(400);
                echo json_encode(['error' => 'Winner must be one of the challenge participants']);
                exit;
            }
            
            // Determine loser
            $loserId = ($winnerId == $challenge['challenger_id']) ? $challenge['defender_id'] : $challenge['challenger_id'];
            
            // Start transaction
            $pdo->beginTransaction();
            
            try {
                // Create match record with scores
                $insertStmt = $pdo->prepare("
                    INSERT INTO matches (ladder_id, winner_id, loser_id, result, completed_at, challenger_score, defender_score, challenge_id, created_at, updated_at) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
                ");
                $result = $isForfeit ? 'forfeited' : 'played';
                
                // Use actual scores as entered - no swapping needed
                $finalChallengerScore = $challengerScore;
                $finalDefenderScore = $defenderScore;
                
                $insertStmt->execute([
                    $challenge['ladder_id'], 
                    $winnerId, 
                    $loserId, 
                    $result,
                    $completedAt,
                    $finalChallengerScore,
                    $finalDefenderScore,
                    $challengeId
                ]);
                
                $matchId = $pdo->lastInsertId();
                
                // Update challenge status to completed
                $updateStmt = $pdo->prepare("
                    UPDATE challenges 
                    SET status = 'completed', updated_at = CURRENT_TIMESTAMP 
                    WHERE id = ?
                ");
                $updateStmt->execute([$challengeId]);
                
                // Update player statistics
                if ($result === 'played') {
                    $winnerStmt = $pdo->prepare("
                        UPDATE players 
                        SET wins_m = wins_m + 1, 
                            matches = matches + 1,
                            points = points + 3
                        WHERE id = ? AND ladder_id = ?
                    ");
                    $winnerStmt->execute([$winnerId, $challenge['ladder_id']]);
                    
                    $loserStmt = $pdo->prepare("
                        UPDATE players 
                        SET losses_m = losses_m + 1, 
                            matches = matches + 1,
                            points = points + 1
                        WHERE id = ? AND ladder_id = ?
                    ");
                    $loserStmt->execute([$loserId, $challenge['ladder_id']]);
                } else {
                    // Forfeit - only forfeiting player gets penalty
                    $forfeitingPlayerId = $loserId; // The loser is the one who forfeited
                    $forfeitStmt = $pdo->prepare("
                        UPDATE players 
                        SET forfeits = forfeits + 1, 
                            points = GREATEST(0, points - 1)
                        WHERE id = ? AND ladder_id = ?
                    ");
                    $forfeitStmt->execute([$forfeitingPlayerId, $challenge['ladder_id']]);
                }
                
                // Update rankings using direct positioning logic
                // Get current ranks of winner and loser
                $rankStmt = $pdo->prepare("
                    SELECT id, rank FROM players 
                    WHERE id IN (?, ?) AND ladder_id = ?
                ");
                $rankStmt->execute([$winnerId, $loserId, $challenge['ladder_id']]);
                $ranks = $rankStmt->fetchAll();
                
                $winnerRank = null;
                $loserRank = null;
                foreach ($ranks as $player) {
                    if ($player['id'] == $winnerId) {
                        $winnerRank = $player['rank'];
                    } else {
                        $loserRank = $player['rank'];
                    }
                }
                
                // Only update rankings if both players have ranks
                if ($winnerRank !== null && $loserRank !== null) {
                    // If winner is ranked lower than loser, move winner above loser
                    if ($winnerRank > $loserRank) {
                        // Shift all players between loser and winner down by 1
                        $shiftStmt = $pdo->prepare("
                            UPDATE players 
                            SET rank = rank + 1 
                            WHERE ladder_id = ? AND rank > ? AND rank < ?
                        ");
                        $shiftStmt->execute([$challenge['ladder_id'], $loserRank, $winnerRank]);
                        
                        // Set winner's rank to loser's rank
                        $winnerStmt = $pdo->prepare("
                            UPDATE players 
                            SET rank = ? 
                            WHERE id = ? AND ladder_id = ?
                        ");
                        $winnerStmt->execute([$loserRank, $winnerId, $challenge['ladder_id']]);
                    }
                } else {
                    // Handle cases where one or both players are unranked
                    if ($winnerRank === null && $loserRank === null) {
                        // First match - both players unranked: Winner gets rank 1, loser gets rank 2
                        $pdo->prepare("UPDATE players SET rank = 1 WHERE id = ? AND ladder_id = ?")->execute([$winnerId, $challenge['ladder_id']]);
                        $pdo->prepare("UPDATE players SET rank = 2 WHERE id = ? AND ladder_id = ?")->execute([$loserId, $challenge['ladder_id']]);
                    } else if ($winnerRank === null && $loserRank !== null) {
                        // Unranked player beats ranked player: Winner takes loser's rank, loser and below move down
                        $pdo->prepare("UPDATE players SET rank = rank + 1 WHERE ladder_id = ? AND rank >= ?")->execute([$challenge['ladder_id'], $loserRank]);
                        $pdo->prepare("UPDATE players SET rank = ? WHERE id = ? AND ladder_id = ?")->execute([$loserRank, $winnerId, $challenge['ladder_id']]);
                    } else if ($winnerRank !== null && $loserRank === null) {
                        // Ranked player beats unranked player: Loser gets rank below winner
                        $pdo->prepare("UPDATE players SET rank = ? WHERE id = ? AND ladder_id = ?")->execute([$winnerRank + 1, $loserId, $challenge['ladder_id']]);
                    }
                }
                
                $pdo->commit();
                
                echo json_encode(['ok' => true, 'id' => $matchId]);
                exit;
                
            } catch (Exception $e) {
                $pdo->rollback();
                throw $e;
            }
        }
        
        // FORFEIT (Apply forfeit penalty)
        if ($op === 'forfeit') {
            $challengeId = intval($input['challenge_id'] ?? 0);
            $forfeitingPlayerId = intval($input['forfeiting_player_id'] ?? 0);
            
            if (!$challengeId || !$forfeitingPlayerId) {
                http_response_code(400);
                echo json_encode(['error' => 'Challenge ID and forfeiting player ID are required']);
                exit;
            }
            
            // Get challenge details
            $challengeStmt = $pdo->prepare("
                SELECT id, ladder_id, challenger_id, defender_id, status 
                FROM challenges 
                WHERE id = ?
            ");
            $challengeStmt->execute([$challengeId]);
            $challenge = $challengeStmt->fetch();
            
            if (!$challenge) {
                http_response_code(404);
                echo json_encode(['error' => 'Challenge not found']);
                exit;
            }
            
            if ($challenge['status'] !== 'pending') {
                http_response_code(400);
                echo json_encode(['error' => 'Challenge is not pending']);
                exit;
            }
            
            // Verify forfeiting player is part of the challenge
            if ($forfeitingPlayerId != $challenge['challenger_id'] && $forfeitingPlayerId != $challenge['defender_id']) {
                http_response_code(400);
                echo json_encode(['error' => 'Forfeiting player must be part of the challenge']);
                exit;
            }
            
            $pdo->beginTransaction();
            
            try {
                // Apply forfeit penalty to forfeiting player
                $forfeitStmt = $pdo->prepare("
                    UPDATE players 
                    SET forfeits = forfeits + 1, 
                        points = GREATEST(0, points - 1)
                    WHERE id = ? AND ladder_id = ?
                ");
                $forfeitStmt->execute([$forfeitingPlayerId, $challenge['ladder_id']]);
                
                // Cancel the challenge
                $cancelStmt = $pdo->prepare("
                    UPDATE challenges 
                    SET status = 'cancelled', updated_at = NOW() 
                    WHERE id = ?
                ");
                $cancelStmt->execute([$challengeId]);
                
                $pdo->commit();
                
                echo json_encode(['ok' => true, 'message' => 'Forfeit penalty applied successfully']);
                exit;
                
            } catch (Exception $e) {
                $pdo->rollback();
                throw $e;
            }
        }
        
        // DELETE (Cancel completed match)
        if ($op === 'delete') {
            $matchId = intval($input['id'] ?? 0);
            
            if (!$matchId) {
                http_response_code(400);
                echo json_encode(['error' => 'Missing match ID']);
                exit;
            }
            
            // Get match details for stats reversal
            $matchStmt = $pdo->prepare("
                SELECT m.*, l.id as ladder_id
                FROM matches m
                JOIN ladders l ON m.ladder_id = l.id
                WHERE m.id = ?
            ");
            $matchStmt->execute([$matchId]);
            $match = $matchStmt->fetch();
            
            if (!$match) {
                http_response_code(404);
                echo json_encode(['error' => 'Match not found']);
                exit;
            }
            
            // Start transaction
            $pdo->beginTransaction();
            
            try {
                // Reverse player stats
                $winnerId = $match['winner_id'];
                $loserId = $match['loser_id'];
                
                // Update winner stats (subtract win points and wins)
                $winnerStmt = $pdo->prepare("
                    UPDATE players 
                    SET points = GREATEST(0, points - 3),
                        wins_m = GREATEST(0, wins_m - 1),
                        matches = GREATEST(0, matches - 1)
                    WHERE id = ?
                ");
                $winnerStmt->execute([$winnerId]);
                
                // Update loser stats (subtract loss points and losses)
                $loserStmt = $pdo->prepare("
                    UPDATE players 
                    SET points = GREATEST(0, points - 1),
                        losses_m = GREATEST(0, losses_m - 1),
                        matches = GREATEST(0, matches - 1)
                    WHERE id = ?
                ");
                $loserStmt->execute([$loserId]);
                
                // Delete the match record
                $deleteStmt = $pdo->prepare("DELETE FROM matches WHERE id = ?");
                $deleteStmt->execute([$matchId]);
                
                // Recalculate rankings for the ladder after match deletion
                $ladderId = $match['ladder_id'];
                
                // Clear all ranks first
                $clearRanksStmt = $pdo->prepare("UPDATE players SET rank = NULL WHERE ladder_id = ?");
                $clearRanksStmt->execute([$ladderId]);
                
                // Get all remaining matches in this ladder to rebuild rankings
                $matchesStmt = $pdo->prepare("
                    SELECT challenger_id, defender_id, winner, challenger_score, defender_score
                    FROM matches 
                    WHERE ladder_id = ?
                    ORDER BY created_at ASC
                ");
                $matchesStmt->execute([$ladderId]);
                $remainingMatches = $matchesStmt->fetchAll();
                
                // Rebuild rankings based on match history (challenge-based system)
                $rank = 1;
                $rankedPlayers = [];
                
                foreach ($remainingMatches as $match) {
                    $challengerId = $match['challenger_id'];
                    $defenderId = $match['defender_id'];
                    $winner = $match['winner'];
                    
                    // Determine winner and loser IDs
                    $winnerId = ($winner === 'C') ? $challengerId : $defenderId;
                    $loserId = ($winner === 'C') ? $defenderId : $challengerId;
                    
                    // Only rank players who haven't been ranked yet
                    if (!in_array($winnerId, $rankedPlayers)) {
                        $rankedPlayers[] = $winnerId;
                        $updateRankStmt = $pdo->prepare("UPDATE players SET rank = ? WHERE id = ?");
                        $updateRankStmt->execute([$rank, $winnerId]);
                        $rank++;
                    }
                    
                    if (!in_array($loserId, $rankedPlayers)) {
                        $rankedPlayers[] = $loserId;
                        $updateRankStmt = $pdo->prepare("UPDATE players SET rank = ? WHERE id = ?");
                        $updateRankStmt->execute([$rank, $loserId]);
                        $rank++;
                    }
                }
                
                $pdo->commit();
                
                echo json_encode(['ok' => true]);
                exit;
                
            } catch (Exception $e) {
                $pdo->rollback();
                throw $e;
            }
        }
        
        http_response_code(400);
        echo json_encode(['error' => 'Invalid operation']);
        exit;
    }
    
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error']);
}
?>
