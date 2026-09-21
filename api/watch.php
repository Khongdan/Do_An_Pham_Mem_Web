<?php
/**
 * api/watch.php
 * Chịu trách nhiệm: trả về dữ liệu cần cho trang xem phim (watch.html)
 * - Thông tin phim, danh sách tập (nếu là series), video_url đang xem
 * - Ghi lại lịch sử xem (WatchHistory) nếu user đã đăng nhập
 *
 * GET ?id=xx&episode=xx (episode tùy chọn, dùng cho phim bộ)
 */

require_once 'db.php';
startSecureSession();

$movieId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
$episodeNum = isset($_GET['episode']) ? (int)$_GET['episode'] : null;

if ($movieId <= 0) {
    sendJSON(["success" => false, "message" => "Thiếu movie_id"], 400);
}

try {
    $stmt = $conn->prepare("
        SELECT movie_id, title, type, trailer_url, video_url, description
        FROM Movies WHERE movie_id = :id AND status = 'active'
    ");
    $stmt->bindValue(':id', $movieId, PDO::PARAM_INT);
    $stmt->execute();
    $movie = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$movie) sendJSON(["success" => false, "message" => "Không tìm thấy phim"], 404);

    $episodes = [];
    $currentVideoUrl = null;
    $currentEpisodeId = null;

    if ($movie['type'] === 'series') {
        $epStmt = $conn->prepare("
            SELECT episode_id, episode_number, episode_title, video_url, duration
            FROM Episodes WHERE movie_id = :id ORDER BY episode_number ASC
        ");
        $epStmt->bindValue(':id', $movieId, PDO::PARAM_INT);
        $epStmt->execute();
        $episodes = $epStmt->fetchAll(PDO::FETCH_ASSOC);

        $target = $episodeNum
            ? array_values(array_filter($episodes, fn($e) => (int)$e['episode_number'] === $episodeNum))
            : [$episodes[0] ?? null];

        if (!empty($target) && $target[0]) {
            $currentVideoUrl = $target[0]['video_url'];
            $currentEpisodeId = $target[0]['episode_id'];
        }
    } else {
        // Phim lẻ - dùng video thật đã upload nếu có, nếu chưa thì dùng video demo
        $currentVideoUrl = !empty($movie['video_url']) ? $movie['video_url'] : "assets/videos/demo.mp4";
    }

    // Ghi lịch sử xem nếu đã đăng nhập
    if (isset($_SESSION['user_id'])) {
        $hist = $conn->prepare("
            INSERT INTO WatchHistory (user_id, movie_id, episode_id) VALUES (:user_id, :movie_id, :episode_id)
        ");
        $hist->bindValue(':user_id', $_SESSION['user_id'], PDO::PARAM_INT);
        $hist->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
        $hist->bindValue(':episode_id', $currentEpisodeId, $currentEpisodeId ? PDO::PARAM_INT : PDO::PARAM_NULL);
        $hist->execute();
    }

    sendJSON([
        "success" => true,
        "data" => [
            "movie_id"    => $movie['movie_id'],
            "title"       => $movie['title'],
            "type"        => $movie['type'],
            "description" => $movie['description'],
            "video_url"   => $currentVideoUrl,
            "episodes"    => $episodes
        ]
    ]);
} catch (PDOException $e) {
    sendJSON(["success" => false, "message" => "Lỗi truy vấn: " . $e->getMessage()], 500);
}
