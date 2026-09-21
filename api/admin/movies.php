<?php
/**
 * api/admin/movies.php
 * Chịu trách nhiệm: CRUD đầy đủ cho bảng Movies (dành riêng cho Admin).
 *
 * GET    ?id=xx        -> lấy 1 phim (kèm genre_ids, actor_ids để đổ vào form sửa)
 * GET    (không id)    -> lấy danh sách phim (có tìm kiếm ?keyword=, phân trang ?page=)
 * POST                 -> thêm phim mới (kèm genre_ids[], actor_ids[])
 * PUT                  -> sửa phim theo movie_id
 * DELETE ?id=xx        -> xóa phim (CASCADE sẽ tự xóa dữ liệu liên quan)
 */

require_once 'guard.php';

$method = $_SERVER['REQUEST_METHOD'];

// ============ GET ============
if ($method === 'GET') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;

    if ($id > 0) {
        $stmt = $conn->prepare("
            SELECT m.*, ISNULL((SELECT AVG(CAST(r.stars AS FLOAT)) FROM Ratings r WHERE r.movie_id = m.movie_id),0) AS rating
            FROM Movies m WHERE m.movie_id = :id
        ");
        $stmt->bindValue(':id', $id, PDO::PARAM_INT);
        $stmt->execute();
        $movie = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$movie) sendJSON(["success" => false, "message" => "Không tìm thấy phim"], 404);

        $g = $conn->prepare("SELECT genre_id FROM MovieGenres WHERE movie_id = :id");
        $g->bindValue(':id', $id, PDO::PARAM_INT);
        $g->execute();
        $movie['genre_ids'] = $g->fetchAll(PDO::FETCH_COLUMN);

        $a = $conn->prepare("SELECT actor_id FROM MovieActors WHERE movie_id = :id");
        $a->bindValue(':id', $id, PDO::PARAM_INT);
        $a->execute();
        $movie['actor_ids'] = $a->fetchAll(PDO::FETCH_COLUMN);

        sendJSON(["success" => true, "data" => $movie]);
    }

    $keyword = isset($_GET['keyword']) ? trim($_GET['keyword']) : '';
    $page  = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
    $limit = 10;
    $offset = ($page - 1) * $limit;

    $sql = "SELECT m.movie_id, m.title, m.poster, m.release_year, m.type, m.status, m.views,
                   d.director_name
            FROM Movies m LEFT JOIN Directors d ON d.director_id = m.director_id
            WHERE 1=1";
    $params = [];
    if ($keyword !== '') {
        $sql .= " AND m.title LIKE :kw";
        $params[':kw'] = '%' . $keyword . '%';
    }
    $sql .= " ORDER BY m.created_at DESC OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY";

    $stmt = $conn->prepare($sql);
    foreach ($params as $k => $v) $stmt->bindValue($k, $v);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->execute();
    $movies = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $countSql = "SELECT COUNT(*) AS total FROM Movies m WHERE 1=1" . ($keyword !== '' ? " AND m.title LIKE :kw" : "");
    $countStmt = $conn->prepare($countSql);
    if ($keyword !== '') $countStmt->bindValue(':kw', '%' . $keyword . '%');
    $countStmt->execute();
    $total = (int)$countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendJSON([
        "success" => true, "data" => $movies, "total" => $total,
        "page" => $page, "totalPages" => (int)ceil($total / $limit)
    ]);
}

// ============ POST (Thêm phim) ============
if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $data = validateMovieInput($input);

    try {
        $conn->beginTransaction();

        $stmt = $conn->prepare("
            INSERT INTO Movies (title, original_title, description, release_year, country, duration,
                                 poster, banner, trailer_url, video_url, type, status, director_id)
            VALUES (:title, :original_title, :description, :release_year, :country, :duration,
                    :poster, :banner, :trailer_url, :video_url, :type, :status, :director_id)
        ");
        bindMovieParams($stmt, $data);
        $stmt->execute();

        $movieId = $conn->lastInsertId();

        saveMovieRelations($conn, $movieId, $data['genre_ids'], $data['actor_ids']);

        $conn->commit();
        sendJSON(["success" => true, "message" => "Đã thêm phim mới", "movie_id" => $movieId]);
    } catch (PDOException $e) {
        $conn->rollBack();
        sendJSON(["success" => false, "message" => "Lỗi khi thêm phim: " . $e->getMessage()], 500);
    }
}

// ============ PUT (Sửa phim) ============
if ($method === 'PUT') {
    $input = json_decode(file_get_contents('php://input'), true);
    $movieId = isset($input['movie_id']) ? (int)$input['movie_id'] : 0;
    if ($movieId <= 0) sendJSON(["success" => false, "message" => "Thiếu movie_id"], 400);

    $data = validateMovieInput($input);

    try {
        $conn->beginTransaction();

        $stmt = $conn->prepare("
            UPDATE Movies SET
                title = :title, original_title = :original_title, description = :description,
                release_year = :release_year, country = :country, duration = :duration,
                poster = :poster, banner = :banner, trailer_url = :trailer_url, video_url = :video_url,
                type = :type, status = :status, director_id = :director_id
            WHERE movie_id = :movie_id
        ");
        bindMovieParams($stmt, $data);
        $stmt->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
        $stmt->execute();

        // Xóa quan hệ cũ rồi thêm lại (cách đơn giản, dễ hiểu cho đồ án)
        $del1 = $conn->prepare("DELETE FROM MovieGenres WHERE movie_id = :id");
        $del1->bindValue(':id', $movieId, PDO::PARAM_INT);
        $del1->execute();

        $del2 = $conn->prepare("DELETE FROM MovieActors WHERE movie_id = :id");
        $del2->bindValue(':id', $movieId, PDO::PARAM_INT);
        $del2->execute();

        saveMovieRelations($conn, $movieId, $data['genre_ids'], $data['actor_ids']);

        $conn->commit();
        sendJSON(["success" => true, "message" => "Đã cập nhật phim"]);
    } catch (PDOException $e) {
        $conn->rollBack();
        sendJSON(["success" => false, "message" => "Lỗi khi cập nhật phim: " . $e->getMessage()], 500);
    }
}

// ============ DELETE ============
if ($method === 'DELETE') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if ($id <= 0) sendJSON(["success" => false, "message" => "Thiếu movie_id"], 400);

    try {
        // Nhờ ON DELETE CASCADE ở database.sql, xóa Movies sẽ tự xóa
        // MovieGenres, MovieActors, Episodes, Ratings, Comments, Favorites, WatchHistory liên quan
        $stmt = $conn->prepare("DELETE FROM Movies WHERE movie_id = :id");
        $stmt->bindValue(':id', $id, PDO::PARAM_INT);
        $stmt->execute();

        sendJSON(["success" => true, "message" => "Đã xóa phim"]);
    } catch (PDOException $e) {
        sendJSON(["success" => false, "message" => "Lỗi khi xóa phim: " . $e->getMessage()], 500);
    }
}

sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);

/* ============ HÀM HỖ TRỢ (helper functions) ============ */

function validateMovieInput($input)
{
    $title = isset($input['title']) ? trim($input['title']) : '';
    $originalTitle = isset($input['original_title']) ? trim($input['original_title']) : '';
    $country = isset($input['country']) ? trim($input['country']) : '';
    $releaseYear = isset($input['release_year']) ? (int)$input['release_year'] : 0;

    if ($title === '') sendJSON(["success" => false, "message" => "Tên phim không được để trống"], 400);
    if ($releaseYear < 1900 || $releaseYear > 2100) sendJSON(["success" => false, "message" => "Năm phát hành không hợp lệ"], 400);

    // Giới hạn độ dài khớp với cột trong database - báo lỗi rõ ràng ở đây
    // thay vì để SQL Server ném ra lỗi "String or binary data would be truncated"
    // khó hiểu đối với người dùng cuối.
    if (mb_strlen($title) > 300) {
        sendJSON(["success" => false, "message" => "Tên phim quá dài (tối đa 300 ký tự, hiện tại: " . mb_strlen($title) . ")"], 400);
    }
    if (mb_strlen($originalTitle) > 300) {
        sendJSON(["success" => false, "message" => "Tên gốc quá dài (tối đa 300 ký tự, hiện tại: " . mb_strlen($originalTitle) . "). Nếu đây là nội dung mô tả phim, vui lòng dán vào ô Mô tả thay vì ô Tên gốc."], 400);
    }
    if (mb_strlen($country) > 150) {
        sendJSON(["success" => false, "message" => "Tên quốc gia quá dài (tối đa 150 ký tự)"], 400);
    }
    foreach (['poster', 'banner', 'trailer_url', 'video_url'] as $urlField) {
        if (isset($input[$urlField]) && mb_strlen(trim($input[$urlField])) > 255) {
            sendJSON(["success" => false, "message" => "Đường dẫn ở trường \"$urlField\" quá dài (tối đa 255 ký tự)"], 400);
        }
    }

    return [
        'title'          => $title,
        'original_title' => $originalTitle !== '' ? $originalTitle : null,
        'description'    => isset($input['description']) ? trim($input['description']) : null,
        'release_year'   => $releaseYear,
        'country'        => $country !== '' ? $country : null,
        'duration'       => isset($input['duration']) ? (int)$input['duration'] : null,
        'poster'         => isset($input['poster']) ? trim($input['poster']) : null,
        'banner'         => isset($input['banner']) ? trim($input['banner']) : null,
        'trailer_url'    => isset($input['trailer_url']) ? trim($input['trailer_url']) : null,
        'video_url'      => isset($input['video_url']) ? trim($input['video_url']) : null,
        'type'           => in_array($input['type'] ?? '', ['movie', 'series']) ? $input['type'] : 'movie',
        'status'         => in_array($input['status'] ?? '', ['active', 'inactive']) ? $input['status'] : 'active',
        'director_id'    => !empty($input['director_id']) ? (int)$input['director_id'] : null,
        'genre_ids'      => isset($input['genre_ids']) && is_array($input['genre_ids']) ? array_map('intval', $input['genre_ids']) : [],
        'actor_ids'      => isset($input['actor_ids']) && is_array($input['actor_ids']) ? array_map('intval', $input['actor_ids']) : [],
    ];
}

function bindMovieParams($stmt, $data)
{
    $stmt->bindValue(':title', $data['title']);
    $stmt->bindValue(':original_title', $data['original_title']);
    $stmt->bindValue(':description', $data['description']);
    $stmt->bindValue(':release_year', $data['release_year'], PDO::PARAM_INT);
    $stmt->bindValue(':country', $data['country']);
    $stmt->bindValue(':duration', $data['duration'], $data['duration'] === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
    $stmt->bindValue(':poster', $data['poster']);
    $stmt->bindValue(':banner', $data['banner']);
    $stmt->bindValue(':trailer_url', $data['trailer_url']);
    $stmt->bindValue(':video_url', $data['video_url']);
    $stmt->bindValue(':type', $data['type']);
    $stmt->bindValue(':status', $data['status']);
    $stmt->bindValue(':director_id', $data['director_id'], $data['director_id'] === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
}

function saveMovieRelations($conn, $movieId, $genreIds, $actorIds)
{
    if (!empty($genreIds)) {
        $stmt = $conn->prepare("INSERT INTO MovieGenres (movie_id, genre_id) VALUES (:movie_id, :genre_id)");
        foreach ($genreIds as $gid) {
            $stmt->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
            $stmt->bindValue(':genre_id', $gid, PDO::PARAM_INT);
            $stmt->execute();
        }
    }
    if (!empty($actorIds)) {
        $stmt = $conn->prepare("INSERT INTO MovieActors (movie_id, actor_id) VALUES (:movie_id, :actor_id)");
        foreach ($actorIds as $aid) {
            $stmt->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
            $stmt->bindValue(':actor_id', $aid, PDO::PARAM_INT);
            $stmt->execute();
        }
    }
}
