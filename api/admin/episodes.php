<?php
/**
 * api/admin/episodes.php
 * CRUD cho bảng Episodes (tập phim - dùng cho phim loại 'series').
 *
 * GET ?movie_id=xx -> danh sách tập của 1 phim
 * GET (không tham số) -> danh sách phim loại series (để chọn trước khi quản lý tập)
 * POST / PUT / DELETE -> thêm/sửa/xóa 1 tập
 */

require_once 'guard.php';
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $movieId = isset($_GET['movie_id']) ? (int)$_GET['movie_id'] : 0;

    if ($movieId > 0) {
        $stmt = $conn->prepare("
            SELECT episode_id, movie_id, episode_number, episode_title, video_url, duration
            FROM Episodes WHERE movie_id = :id ORDER BY episode_number ASC
        ");
        $stmt->bindValue(':id', $movieId, PDO::PARAM_INT);
        $stmt->execute();
        sendJSON(["success" => true, "data" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    }

    // Danh sách phim loại series để chọn
    $rows = $conn->query("
        SELECT m.movie_id, m.title, m.poster,
               (SELECT COUNT(*) FROM Episodes e WHERE e.movie_id = m.movie_id) AS episode_count
        FROM Movies m WHERE m.type = 'series' ORDER BY m.title
    ")->fetchAll(PDO::FETCH_ASSOC);
    sendJSON(["success" => true, "data" => $rows]);
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $movieId = isset($input['movie_id']) ? (int)$input['movie_id'] : 0;
    $epNumber = isset($input['episode_number']) ? (int)$input['episode_number'] : 0;
    $epTitle = isset($input['episode_title']) ? trim($input['episode_title']) : null;
    $videoUrl = isset($input['video_url']) ? trim($input['video_url']) : '';
    $duration = isset($input['duration']) ? (int)$input['duration'] : null;

    if ($movieId <= 0 || $epNumber <= 0 || $videoUrl === '') {
        sendJSON(["success" => false, "message" => "Vui lòng nhập đầy đủ movie_id, số tập và video_url"], 400);
    }

    $stmt = $conn->prepare("
        INSERT INTO Episodes (movie_id, episode_number, episode_title, video_url, duration)
        VALUES (:movie_id, :ep_number, :ep_title, :video_url, :duration)
    ");
    $stmt->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
    $stmt->bindValue(':ep_number', $epNumber, PDO::PARAM_INT);
    $stmt->bindValue(':ep_title', $epTitle);
    $stmt->bindValue(':video_url', $videoUrl);
    $stmt->bindValue(':duration', $duration, $duration === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
    $stmt->execute();

    sendJSON(["success" => true, "message" => "Đã thêm tập phim"]);
}

if ($method === 'PUT') {
    $input = json_decode(file_get_contents('php://input'), true);
    $id = isset($input['episode_id']) ? (int)$input['episode_id'] : 0;
    if ($id <= 0) sendJSON(["success" => false, "message" => "Thiếu episode_id"], 400);

    $stmt = $conn->prepare("
        UPDATE Episodes SET episode_number = :ep_number, episode_title = :ep_title,
               video_url = :video_url, duration = :duration
        WHERE episode_id = :id
    ");
    $stmt->bindValue(':ep_number', (int)$input['episode_number'], PDO::PARAM_INT);
    $stmt->bindValue(':ep_title', trim($input['episode_title'] ?? ''));
    $stmt->bindValue(':video_url', trim($input['video_url'] ?? ''));
    $duration = isset($input['duration']) ? (int)$input['duration'] : null;
    $stmt->bindValue(':duration', $duration, $duration === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
    $stmt->bindValue(':id', $id, PDO::PARAM_INT);
    $stmt->execute();

    sendJSON(["success" => true, "message" => "Đã cập nhật tập phim"]);
}

if ($method === 'DELETE') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if ($id <= 0) sendJSON(["success" => false, "message" => "Thiếu episode_id"], 400);

    $stmt = $conn->prepare("DELETE FROM Episodes WHERE episode_id = :id");
    $stmt->bindValue(':id', $id, PDO::PARAM_INT);
    $stmt->execute();
    sendJSON(["success" => true, "message" => "Đã xóa tập phim"]);
}

sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
