<?php
/**
 * api/comments.php
 * Chịu trách nhiệm: SELECT / INSERT / DELETE bình luận của 1 phim.
 *
 * GET  ?movie_id=xx           -> lấy danh sách bình luận
 * POST { movie_id, content }  -> thêm bình luận (yêu cầu đăng nhập)
 * DELETE ?comment_id=xx       -> xóa bình luận của chính user đó
 */

require_once 'db.php';
startSecureSession();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $movieId = isset($_GET['movie_id']) ? (int)$_GET['movie_id'] : 0;
    if ($movieId <= 0) sendJSON(["success" => false, "message" => "Thiếu movie_id"], 400);

    $stmt = $conn->prepare("
        SELECT c.comment_id, c.content, c.created_at, u.user_id, u.username, u.avatar
        FROM Comments c
        JOIN Users u ON u.user_id = c.user_id
        WHERE c.movie_id = :movie_id
        ORDER BY c.created_at DESC
    ");
    $stmt->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
    $stmt->execute();
    sendJSON(["success" => true, "data" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
}

if ($method === 'POST') {
    if (!isset($_SESSION['user_id'])) {
        sendJSON(["success" => false, "message" => "Bạn cần đăng nhập để bình luận"], 401);
    }

    $input = json_decode(file_get_contents('php://input'), true);
    $movieId = isset($input['movie_id']) ? (int)$input['movie_id'] : 0;
    $content = isset($input['content']) ? trim($input['content']) : '';

    if ($movieId <= 0 || $content === '') {
        sendJSON(["success" => false, "message" => "Dữ liệu không hợp lệ"], 400);
    }
    if (mb_strlen($content) > 1000) {
        sendJSON(["success" => false, "message" => "Bình luận quá dài"], 400);
    }

    $stmt = $conn->prepare("
        INSERT INTO Comments (user_id, movie_id, content)
        VALUES (:user_id, :movie_id, :content)
    ");
    $stmt->bindValue(':user_id', $_SESSION['user_id'], PDO::PARAM_INT);
    $stmt->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
    $stmt->bindValue(':content', $content);
    $stmt->execute();

    sendJSON(["success" => true, "message" => "Đã đăng bình luận"]);
}

if ($method === 'DELETE') {
    if (!isset($_SESSION['user_id'])) {
        sendJSON(["success" => false, "message" => "Bạn cần đăng nhập"], 401);
    }

    parse_str(file_get_contents('php://input'), $params);
    $commentId = isset($params['comment_id']) ? (int)$params['comment_id'] : 0;
    if ($commentId <= 0) sendJSON(["success" => false, "message" => "Thiếu comment_id"], 400);

    // Chỉ cho xóa bình luận của chính mình (trừ khi là admin)
    $sql = "DELETE FROM Comments WHERE comment_id = :id AND user_id = :user_id";
    if ($_SESSION['role'] === 'admin') {
        $sql = "DELETE FROM Comments WHERE comment_id = :id";
    }
    $stmt = $conn->prepare($sql);
    $stmt->bindValue(':id', $commentId, PDO::PARAM_INT);
    if ($_SESSION['role'] !== 'admin') {
        $stmt->bindValue(':user_id', $_SESSION['user_id'], PDO::PARAM_INT);
    }
    $stmt->execute();

    sendJSON(["success" => true, "message" => "Đã xóa bình luận"]);
}

sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
