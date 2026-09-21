<?php
/**
 * api/admin/directors.php
 * CRUD cho bảng Directors (đạo diễn).
 */

require_once 'guard.php';
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $rows = $conn->query("
        SELECT d.director_id, d.director_name, d.photo,
               (SELECT COUNT(*) FROM Movies m WHERE m.director_id = d.director_id) AS movie_count
        FROM Directors d ORDER BY d.director_name
    ")->fetchAll(PDO::FETCH_ASSOC);
    sendJSON(["success" => true, "data" => $rows]);
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $name = isset($input['director_name']) ? trim($input['director_name']) : '';
    $photo = isset($input['photo']) ? trim($input['photo']) : null;
    if ($name === '') sendJSON(["success" => false, "message" => "Tên đạo diễn không được để trống"], 400);

    $stmt = $conn->prepare("INSERT INTO Directors (director_name, photo) VALUES (:name, :photo)");
    $stmt->bindValue(':name', $name);
    $stmt->bindValue(':photo', $photo ?: 'assets/images/person-default.png');
    $stmt->execute();
    sendJSON(["success" => true, "message" => "Đã thêm đạo diễn"]);
}

if ($method === 'PUT') {
    $input = json_decode(file_get_contents('php://input'), true);
    $id = isset($input['director_id']) ? (int)$input['director_id'] : 0;
    $name = isset($input['director_name']) ? trim($input['director_name']) : '';
    $photo = isset($input['photo']) ? trim($input['photo']) : null;
    if ($id <= 0 || $name === '') sendJSON(["success" => false, "message" => "Dữ liệu không hợp lệ"], 400);

    $stmt = $conn->prepare("UPDATE Directors SET director_name = :name, photo = :photo WHERE director_id = :id");
    $stmt->bindValue(':name', $name);
    $stmt->bindValue(':photo', $photo ?: 'assets/images/person-default.png');
    $stmt->bindValue(':id', $id, PDO::PARAM_INT);
    $stmt->execute();
    sendJSON(["success" => true, "message" => "Đã cập nhật đạo diễn"]);
}

if ($method === 'DELETE') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if ($id <= 0) sendJSON(["success" => false, "message" => "Thiếu director_id"], 400);

    $stmt = $conn->prepare("DELETE FROM Directors WHERE director_id = :id");
    $stmt->bindValue(':id', $id, PDO::PARAM_INT);
    $stmt->execute();
    sendJSON(["success" => true, "message" => "Đã xóa đạo diễn"]);
}

sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
