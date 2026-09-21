<?php
/**
 * api/history.php
 * Chịu trách nhiệm: trả về lịch sử xem phim của user hiện tại (Session).
 * GROUP theo movie_id để không lặp lại phim đã xem nhiều lần,
 * lấy lần xem gần nhất làm mốc sắp xếp.
 *
 * GET -> danh sách lịch sử xem
 * DELETE ?movie_id=xx -> xóa 1 mục khỏi lịch sử (xóa mọi bản ghi của phim đó)
 * DELETE (không có movie_id) -> xóa toàn bộ lịch sử
 */

require_once 'db.php';
startSecureSession();

if (!isset($_SESSION['user_id'])) {
    sendJSON(["success" => false, "message" => "Bạn cần đăng nhập"], 401);
}

$userId = $_SESSION['user_id'];
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $conn->prepare("
        SELECT m.movie_id, m.title, m.release_year, m.poster, m.type,
               MAX(h.watched_at) AS last_watched,
               ISNULL((SELECT AVG(CAST(r.stars AS FLOAT)) FROM Ratings r WHERE r.movie_id = m.movie_id), 0) AS rating
        FROM WatchHistory h
        JOIN Movies m ON m.movie_id = h.movie_id
        WHERE h.user_id = :user_id
        GROUP BY m.movie_id, m.title, m.release_year, m.poster, m.type
        ORDER BY MAX(h.watched_at) DESC
    ");
    $stmt->bindValue(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $data = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($data as &$m) $m['rating'] = round((float)$m['rating'], 1);

    sendJSON(["success" => true, "data" => $data]);
}

if ($method === 'DELETE') {
    $movieId = isset($_GET['movie_id']) ? (int)$_GET['movie_id'] : 0;

    if ($movieId > 0) {
        $stmt = $conn->prepare("DELETE FROM WatchHistory WHERE user_id = :user_id AND movie_id = :movie_id");
        $stmt->bindValue(':user_id', $userId, PDO::PARAM_INT);
        $stmt->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
        $stmt->execute();
        sendJSON(["success" => true, "message" => "Đã xóa khỏi lịch sử xem"]);
    } else {
        $stmt = $conn->prepare("DELETE FROM WatchHistory WHERE user_id = :user_id");
        $stmt->bindValue(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        sendJSON(["success" => true, "message" => "Đã xóa toàn bộ lịch sử xem"]);
    }
}

sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
