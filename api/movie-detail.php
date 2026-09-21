<?php
/**
 * api/movie-detail.php
 * Chịu trách nhiệm: trả về TOÀN BỘ thông tin chi tiết của 1 phim
 * (thông tin phim, đạo diễn, diễn viên, thể loại, tập phim, rating trung bình,
 *  số lượt rating, phim liên quan).
 *
 * Request: GET
 * Params: id (bắt buộc - movie_id)
 *
 * Response: JSON { success, data }
 */

require_once 'db.php';

$movieId = isset($_GET['id']) ? (int)$_GET['id'] : 0;

if ($movieId <= 0) {
    sendJSON(["success" => false, "message" => "Thiếu hoặc sai movie_id"], 400);
}

try {
    // 1. Thông tin phim chính + đạo diễn + rating trung bình
    $sql = "
        SELECT m.movie_id, m.title, m.original_title, m.description, m.release_year,
               m.country, m.duration, m.poster, m.banner, m.trailer_url, m.type,
               m.views, d.director_name,
               ISNULL((SELECT AVG(CAST(r.stars AS FLOAT)) FROM Ratings r WHERE r.movie_id = m.movie_id), 0) AS rating,
               (SELECT COUNT(*) FROM Ratings r WHERE r.movie_id = m.movie_id) AS rating_count
        FROM Movies m
        LEFT JOIN Directors d ON d.director_id = m.director_id
        WHERE m.movie_id = :id AND m.status = 'active'
    ";
    $stmt = $conn->prepare($sql);
    $stmt->bindValue(':id', $movieId, PDO::PARAM_INT);
    $stmt->execute();
    $movie = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$movie) {
        sendJSON(["success" => false, "message" => "Không tìm thấy phim"], 404);
    }
    $movie['rating'] = round((float)$movie['rating'], 1);

    // 2. Thể loại
    $stmt = $conn->prepare("
        SELECT g.genre_name FROM Genres g
        JOIN MovieGenres mg ON mg.genre_id = g.genre_id
        WHERE mg.movie_id = :id
    ");
    $stmt->bindValue(':id', $movieId, PDO::PARAM_INT);
    $stmt->execute();
    $movie['genres'] = $stmt->fetchAll(PDO::FETCH_COLUMN);

    // 3. Diễn viên
    $stmt = $conn->prepare("
        SELECT a.actor_id, a.actor_name, a.photo FROM Actors a
        JOIN MovieActors ma ON ma.actor_id = a.actor_id
        WHERE ma.movie_id = :id
    ");
    $stmt->bindValue(':id', $movieId, PDO::PARAM_INT);
    $stmt->execute();
    $movie['actors'] = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // 4. Danh sách tập (nếu là phim bộ)
    $stmt = $conn->prepare("
        SELECT episode_id, episode_number, episode_title, video_url, duration
        FROM Episodes WHERE movie_id = :id ORDER BY episode_number ASC
    ");
    $stmt->bindValue(':id', $movieId, PDO::PARAM_INT);
    $stmt->execute();
    $movie['episodes'] = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // 5. Phim liên quan (cùng thể loại, khác movie_id, lấy 6 phim)
    $stmt = $conn->prepare("
        SELECT TOP 6 m2.movie_id, m2.title, m2.release_year, m2.poster, m2.type,
               ISNULL((SELECT AVG(CAST(r.stars AS FLOAT)) FROM Ratings r WHERE r.movie_id = m2.movie_id), 0) AS rating
        FROM Movies m2
        JOIN MovieGenres mg2 ON mg2.movie_id = m2.movie_id
        WHERE mg2.genre_id IN (SELECT genre_id FROM MovieGenres WHERE movie_id = :id)
          AND m2.movie_id != :id2
          AND m2.status = 'active'
        GROUP BY m2.movie_id, m2.title, m2.release_year, m2.poster, m2.type, m2.views
        ORDER BY m2.views DESC
    ");
    $stmt->bindValue(':id', $movieId, PDO::PARAM_INT);
    $stmt->bindValue(':id2', $movieId, PDO::PARAM_INT);
    $stmt->execute();
    $related = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($related as &$r) {
        $r['rating'] = round((float)$r['rating'], 1);
    }
    $movie['related'] = $related;

    // 6. Tăng lượt xem mỗi khi có người xem trang chi tiết
    $update = $conn->prepare("UPDATE Movies SET views = views + 1 WHERE movie_id = :id");
    $update->bindValue(':id', $movieId, PDO::PARAM_INT);
    $update->execute();

    sendJSON(["success" => true, "data" => $movie]);
} catch (PDOException $e) {
    sendJSON(["success" => false, "message" => "Lỗi truy vấn: " . $e->getMessage()], 500);
}
