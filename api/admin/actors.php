<?php
/**
 * api/admin/actors.php
 * CRUD cho bảng Actors (diễn viên).
 */

require_once 'guard.php';
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $rows = $conn->query("
        SELECT a.actor_id, a.actor_name, a.photo,
               (SELECT COUNT(*) FROM MovieActors ma WHERE ma.actor_id = a.actor_id) AS movie_count
        FROM Actors a ORDER BY a.actor_name
    ")->fetchAll(PDO::FETCH_ASSOC);
    sendJSON(["success" => true, "data" => $rows]);
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $name = isset($input['actor_name']) ? trim($input['actor_name']) : '';
    $photo = isset($input['photo']) ? trim($input['photo']) : null;
    if ($name === '') sendJSON(["success" => false, "message" => "Tên diễn viên không được để trống"], 400);

    $stmt = $conn->prepare("INSERT INTO Actors (actor_name, photo) VALUES (:name, :photo)");
    $stmt->bindValue(':name', $name);
    $stmt->bindValue(':photo', $photo ?: 'assets/images/person-default.png');
    $stmt->execute();
    sendJSON(["success" => true, "message" => "Đã thêm diễn viên"]);
}

if ($method === 'PUT') {
    $input = json_decode(file_get_contents('php://input'), true);
    $id = isset($input['actor_id']) ? (int)$input['actor_id'] : 0;
    $name = isset($input['actor_name']) ? trim($input['actor_name']) : '';
    $photo = isset($input['photo']) ? trim($input['photo']) : null;
    if ($id <= 0 || $name === '') sendJSON(["success" => false, "message" => "Dữ liệu không hợp lệ"], 400);

    $stmt = $conn->prepare("UPDATE Actors SET actor_name = :name, photo = :photo WHERE actor_id = :id");
    $stmt->bindValue(':name', $name);
    $stmt->bindValue(':photo', $photo ?: 'assets/images/person-default.png');
    $stmt->bindValue(':id', $id, PDO::PARAM_INT);
    $stmt->execute();
    sendJSON(["success" => true, "message" => "Đã cập nhật diễn viên"]);
}

if ($method === 'DELETE') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if ($id <= 0) sendJSON(["success" => false, "message" => "Thiếu actor_id"], 400);

    $stmt = $conn->prepare("DELETE FROM Actors WHERE actor_id = :id");
    $stmt->bindValue(':id', $id, PDO::PARAM_INT);
    $stmt->execute();
    sendJSON(["success" => true, "message" => "Đã xóa diễn viên"]);
}

sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
