<?php
require_once __DIR__ . '/../core/_bootstrap.php';
// auth_or_die(); // Disabled for direct admin access

$slug = $_GET['ladder'] ?? '';
if ($slug === '') bad(400, 'ladder_required');

// find ladder id
$stmt = $pdo->prepare("SELECT id FROM ladders WHERE slug = ?");
$stmt->execute([$slug]);
$ladder = $stmt->fetch();
if (!$ladder) bad(404, 'ladder_not_found');

// players for ladder; unranked keep NULL, shown last
$sql = "SELECT id, name, email, rank,
               wins_m, losses_m, forfeits, points, matches
        FROM players
        WHERE ladder_id = ?
        ORDER BY (rank IS NULL), rank, name";
$ps = $pdo->prepare($sql);
$ps->execute([$ladder['id']]);
ok(['ladder'=>$slug, 'players'=>$ps->fetchAll()]);
