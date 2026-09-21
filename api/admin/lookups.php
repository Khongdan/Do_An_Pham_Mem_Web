<?php
/**
 * api/admin/lookups.php
 * Chịu trách nhiệm: trả về danh sách Genres, Directors, Actors
 * để đổ vào các dropdown/checkbox trong form thêm/sửa phim ở Admin.
 */

require_once 'guard.php';

$genres    = $conn->query("SELECT genre_id, genre_name FROM Genres ORDER BY genre_name")->fetchAll(PDO::FETCH_ASSOC);
$directors = $conn->query("SELECT director_id, director_name FROM Directors ORDER BY director_name")->fetchAll(PDO::FETCH_ASSOC);
$actors    = $conn->query("SELECT actor_id, actor_name FROM Actors ORDER BY actor_name")->fetchAll(PDO::FETCH_ASSOC);

sendJSON([
    "success" => true,
    "data" => [
        "genres"    => $genres,
        "directors" => $directors,
        "actors"    => $actors
    ]
]);
