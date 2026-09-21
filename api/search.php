<?php
/**
 * api/search.php
 * Chịu trách nhiệm: tìm kiếm phim theo từ khóa (tên phim hoặc tên gốc).
 *
 * Request: GET
 * Params: keyword (bắt buộc), limit (tùy chọn, mặc định 8)
 *
 * Response: JSON { success, data }
 */

require_once 'db.php';

$keyword = isset($_GET['keyword']) ? trim($_GET['keyword']) : '';
$limit   = isset($_GET['limit']) ? max(1, (int)$_GET['limit']) : 8;

if ($keyword === '') {
    sendJSON(["success" => true, "data" => []]);
}

try {
    $sql = "
        SELECT TOP (:limit)
               m.movie_id, m.title, m.original_title, m.release_year, m.poster, m.type,
               ISNULL((SELECT AVG(CAST(r.stars AS FLOAT)) FROM Ratings r WHERE r.movie_id = m.movie_id), 0) AS rating,
               STRING_AGG(g.genre_name, ', ') AS genres
        FROM Movies m
        LEFT JOIN MovieGenres mg ON mg.movie_id = m.movie_id
        LEFT JOIN Genres g ON g.genre_id = mg.genre_id
        WHERE m.status = 'active'
          AND (m.title LIKE :kw OR m.original_title LIKE :kw)
        GROUP BY m.movie_id, m.title, m.original_title, m.release_year, m.poster, m.type, m.views
        ORDER BY m.views DESC
    ";

    $stmt = $conn->prepare($sql);
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindValue(':kw', '%' . $keyword . '%');
    $stmt->execute();
    $movies = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($movies as &$m) {
        $m['rating'] = round((float)$m['rating'], 1);
    }

    sendJSON(["success" => true, "data" => $movies]);
} catch (PDOException $e) {
    sendJSON(["success" => false, "message" => "Lỗi tìm kiếm: " . $e->getMessage()], 500);
}
