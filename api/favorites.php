<?php
/**
 * api/favorites.php
 * Chịu trách nhiệm: thêm / xóa / kiểm tra / liệt kê phim yêu thích của user.
 *
 * GET    ?movie_id=xx   -> kiểm tra đã yêu thích chưa (nếu có movie_id)
 * GET    (không có movie_id) -> lấy toàn bộ danh sách yêu thích của user hiện tại
 * POST   { movie_id }   -> thêm yêu thích
 * DELETE ?movie_id=xx   -> bỏ yêu thích
 */

require_once 'db.php';
startSecureSession();

if (!isset($_SESSION['user_id'])) {
    sendJSON(["success" => false, "message" => "Bạn cần đăng nhập"], 401);
}

$userId = $_SESSION['user_id'];
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $movieId = isset($_GET['movie_id']) ? (int)$_GET['movie_id'] : 0;

    if ($movieId > 0) {
        $stmt = $conn->prepare("SELECT favorite_id FROM Favorites WHERE user_id = :user_id AND movie_id = :movie_id");
        $stmt->bindValue(':user_id', $userId, PDO::PARAM_INT);
        $stmt->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
        $stmt->execute();
        sendJSON(["success" => true, "isFavorite" => (bool)$stmt->fetch()]);
    } else {
        $stmt = $conn->prepare("
            SELECT m.movie_id, m.title, m.release_year, m.poster, m.type,
                   ISNULL((SELECT AVG(CAST(r.stars AS FLOAT)) FROM Ratings r WHERE r.movie_id = m.movie_id), 0) AS rating
            FROM Favorites f
            JOIN Movies m ON m.movie_id = f.movie_id
            WHERE f.user_id = :user_id
            ORDER BY f.created_at DESC
        ");
        $stmt->bindValue(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        $data = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($data as &$m) $m['rating'] = round((float)$m['rating'], 1);
        sendJSON(["success" => true, "data" => $data]);
    }
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $movieId = isset($input['movie_id']) ? (int)$input['movie_id'] : 0;
    if ($movieId <= 0) sendJSON(["success" => false, "message" => "Thiếu movie_id"], 400);

    try {
        $stmt = $conn->prepare("INSERT INTO Favorites (user_id, movie_id) VALUES (:user_id, :movie_id)");
        $stmt->bindValue(':user_id', $userId, PDO::PARAM_INT);
        $stmt->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
        $stmt->execute();
        sendJSON(["success" => true, "message" => "Đã thêm vào yêu thích"]);
    } catch (PDOException $e) {
        // Trường hợp đã tồn tại (UNIQUE constraint) -> vẫn coi là thành công
        sendJSON(["success" => true, "message" => "Phim đã có trong danh sách yêu thích"]);
    }
}

if ($method === 'DELETE') {
    $movieId = isset($_GET['movie_id']) ? (int)$_GET['movie_id'] : 0;
    if ($movieId <= 0) sendJSON(["success" => false, "message" => "Thiếu movie_id"], 400);

    $stmt = $conn->prepare("DELETE FROM Favorites WHERE user_id = :user_id AND movie_id = :movie_id");
    $stmt->bindValue(':user_id', $userId, PDO::PARAM_INT);
    $stmt->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
    $stmt->execute();

    sendJSON(["success" => true, "message" => "Đã bỏ yêu thích"]);
}

sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
