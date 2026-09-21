<?php
/**
 * api/admin/genres.php
 * CRUD cho bảng Genres (thể loại phim).
 * GET (danh sách + số phim thuộc mỗi thể loại), POST (thêm), PUT (sửa), DELETE (xóa)
 */

require_once 'guard.php';
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $rows = $conn->query("
        SELECT g.genre_id, g.genre_name,
               (SELECT COUNT(*) FROM MovieGenres mg WHERE mg.genre_id = g.genre_id) AS movie_count
        FROM Genres g ORDER BY g.genre_name
    ")->fetchAll(PDO::FETCH_ASSOC);
    sendJSON(["success" => true, "data" => $rows]);
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $name = isset($input['genre_name']) ? trim($input['genre_name']) : '';
    if ($name === '') sendJSON(["success" => false, "message" => "Tên thể loại không được để trống"], 400);

    try {
        $stmt = $conn->prepare("INSERT INTO Genres (genre_name) VALUES (:name)");
        $stmt->bindValue(':name', $name);
        $stmt->execute();
        sendJSON(["success" => true, "message" => "Đã thêm thể loại"]);
    } catch (PDOException $e) {
        sendJSON(["success" => false, "message" => "Thể loại đã tồn tại hoặc lỗi hệ thống"], 409);
    }
}

if ($method === 'PUT') {
    $input = json_decode(file_get_contents('php://input'), true);
    $id = isset($input['genre_id']) ? (int)$input['genre_id'] : 0;
    $name = isset($input['genre_name']) ? trim($input['genre_name']) : '';
    if ($id <= 0 || $name === '') sendJSON(["success" => false, "message" => "Dữ liệu không hợp lệ"], 400);

    $stmt = $conn->prepare("UPDATE Genres SET genre_name = :name WHERE genre_id = :id");
    $stmt->bindValue(':name', $name);
    $stmt->bindValue(':id', $id, PDO::PARAM_INT);
    $stmt->execute();
    sendJSON(["success" => true, "message" => "Đã cập nhật thể loại"]);
}

if ($method === 'DELETE') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if ($id <= 0) sendJSON(["success" => false, "message" => "Thiếu genre_id"], 400);

    $stmt = $conn->prepare("DELETE FROM Genres WHERE genre_id = :id");
    $stmt->bindValue(':id', $id, PDO::PARAM_INT);
    $stmt->execute();
    sendJSON(["success" => true, "message" => "Đã xóa thể loại"]);
}

sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
