<?php
/**
 * api/movies.php
 * Chịu trách nhiệm: lấy danh sách phim theo nhiều tiêu chí
 * (nổi bật, mới nhất, phổ biến, đánh giá cao, danh sách có filter/sort/pagination).
 *
 * Request: GET
 * Params:
 *   type      = featured | newest | popular | top-rated | list  (mặc định: list)
 *   search    = từ khóa tìm kiếm theo tên phim (tùy chọn, dùng khi type=list)
 *   genre     = tên thể loại (tùy chọn)
 *   year      = năm phát hành (tùy chọn)
 *   country   = quốc gia (tùy chọn)
 *   sort      = newest | popular | rating | az   (tùy chọn, dùng khi type=list)
 *   page      = số trang (mặc định 1)
 *   limit     = số phim / trang (mặc định 12)
 *
 * Response: JSON { success, data, total, page, totalPages }
 */

require_once 'db.php';

$type    = isset($_GET['type']) ? $_GET['type'] : 'list';
$search  = isset($_GET['search']) ? trim($_GET['search']) : '';
$genre   = isset($_GET['genre']) ? trim($_GET['genre']) : '';
$year    = isset($_GET['year']) ? trim($_GET['year']) : '';
$country = isset($_GET['country']) ? trim($_GET['country']) : '';
$sort    = isset($_GET['sort']) ? $_GET['sort'] : 'newest';
$page    = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
$limit   = isset($_GET['limit']) ? max(1, (int)$_GET['limit']) : 12;
$offset  = ($page - 1) * $limit;

// Base SELECT dùng chung, gom rating trung bình bằng subquery
$baseSelect = "
    SELECT m.movie_id, m.title, m.original_title, m.release_year, m.country,
           m.duration, m.poster, m.banner, m.trailer_url, m.type, m.views,
           m.description,
           ISNULL((SELECT AVG(CAST(r.stars AS FLOAT)) FROM Ratings r WHERE r.movie_id = m.movie_id), 0) AS rating,
           STRING_AGG(g.genre_name, ', ') AS genres
    FROM Movies m
    LEFT JOIN MovieGenres mg ON mg.movie_id = m.movie_id
    LEFT JOIN Genres g ON g.genre_id = mg.genre_id
    WHERE m.status = 'active'
";

$params = [];

// Lọc theo type (các khối phim ở trang chủ)
switch ($type) {
    case 'featured':
        // Phim nổi bật: rating cao + lượt xem cao
        $baseSelect .= " GROUP BY m.movie_id, m.title, m.original_title, m.release_year, m.country,
                          m.duration, m.poster, m.banner, m.trailer_url, m.type, m.views, m.description
                          ORDER BY m.views DESC";
        $limit = 5;
        $offset = 0;
        break;

    case 'newest':
        $baseSelect .= " GROUP BY m.movie_id, m.title, m.original_title, m.release_year, m.country,
                          m.duration, m.poster, m.banner, m.trailer_url, m.type, m.views, m.description
                          ORDER BY m.created_at DESC";
        break;

    case 'popular':
        $baseSelect .= " GROUP BY m.movie_id, m.title, m.original_title, m.release_year, m.country,
                          m.duration, m.poster, m.banner, m.trailer_url, m.type, m.views, m.description
                          ORDER BY m.views DESC";
        break;

    case 'top-rated':
        $baseSelect .= " GROUP BY m.movie_id, m.title, m.original_title, m.release_year, m.country,
                          m.duration, m.poster, m.banner, m.trailer_url, m.type, m.views, m.description
                          ORDER BY rating DESC";
        break;

    case 'list':
    default:
        // Áp dụng tìm kiếm theo từ khóa (tên phim hoặc tên gốc)
        if ($search !== '') {
            $baseSelect .= " AND (m.title LIKE :search OR m.original_title LIKE :search)";
            $params[':search'] = '%' . $search . '%';
        }

        // Áp dụng filter
        if ($genre !== '') {
            $baseSelect .= " AND EXISTS (
                SELECT 1 FROM MovieGenres mg2
                JOIN Genres g2 ON g2.genre_id = mg2.genre_id
                WHERE mg2.movie_id = m.movie_id AND g2.genre_name = :genre
            )";
            $params[':genre'] = $genre;
        }
        if ($year !== '') {
            $baseSelect .= " AND m.release_year = :year";
            $params[':year'] = $year;
        }
        if ($country !== '') {
            $baseSelect .= " AND m.country = :country";
            $params[':country'] = $country;
        }

        $baseSelect .= " GROUP BY m.movie_id, m.title, m.original_title, m.release_year, m.country,
                          m.duration, m.poster, m.banner, m.trailer_url, m.type, m.views, m.description";

        // Áp dụng sort
        switch ($sort) {
            case 'popular':
                $baseSelect .= " ORDER BY m.views DESC";
                break;
            case 'rating':
                $baseSelect .= " ORDER BY rating DESC";
                break;
            case 'az':
                $baseSelect .= " ORDER BY m.title ASC";
                break;
            case 'newest':
            default:
                $baseSelect .= " ORDER BY m.created_at DESC";
                break;
        }
        break;
}

// Phân trang (SQL Server: OFFSET/FETCH)
$baseSelect .= " OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY";

try {
    $stmt = $conn->prepare($baseSelect);
    foreach ($params as $key => $val) {
        $stmt->bindValue($key, $val);
    }
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->execute();
    $movies = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Đếm tổng số phim (dùng cho pagination ở trang danh sách)
    $countSql = "SELECT COUNT(DISTINCT m.movie_id) AS total
                 FROM Movies m
                 LEFT JOIN MovieGenres mg ON mg.movie_id = m.movie_id
                 LEFT JOIN Genres g ON g.genre_id = mg.genre_id
                 WHERE m.status = 'active'";
    $countParams = [];
    if ($type === 'list') {
        if ($search !== '') {
            $countSql .= " AND (m.title LIKE :search OR m.original_title LIKE :search)";
            $countParams[':search'] = '%' . $search . '%';
        }
        if ($genre !== '') {
            $countSql .= " AND EXISTS (
                SELECT 1 FROM MovieGenres mg2
                JOIN Genres g2 ON g2.genre_id = mg2.genre_id
                WHERE mg2.movie_id = m.movie_id AND g2.genre_name = :genre
            )";
            $countParams[':genre'] = $genre;
        }
        if ($year !== '') {
            $countSql .= " AND m.release_year = :year";
            $countParams[':year'] = $year;
        }
        if ($country !== '') {
            $countSql .= " AND m.country = :country";
            $countParams[':country'] = $country;
        }
    }
    $countStmt = $conn->prepare($countSql);
    foreach ($countParams as $key => $val) {
        $countStmt->bindValue($key, $val);
    }
    $countStmt->execute();
    $total = (int)$countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    // Ép kiểu rating về số thực làm tròn 1 chữ số
    foreach ($movies as &$m) {
        $m['rating'] = round((float)$m['rating'], 1);
        $m['genres'] = $m['genres'] ?? '';
    }

    sendJSON([
        "success"    => true,
        "data"       => $movies,
        "total"      => $total,
        "page"       => $page,
        "totalPages" => (int)ceil($total / $limit)
    ]);
} catch (PDOException $e) {
    sendJSON(["success" => false, "message" => "Lỗi truy vấn: " . $e->getMessage()], 500);
}
