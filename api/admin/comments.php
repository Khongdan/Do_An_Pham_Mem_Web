<?php
/**
 * api/admin/comments.php
 * Chịu trách nhiệm: liệt kê toàn bộ bình luận (kèm tên phim, tên user) và xóa bình luận vi phạm.
 *
 * GET ?keyword=&page=  -> danh sách bình luận
 * DELETE ?id=xx        -> xóa 1 bình luận
 */

require_once 'guard.php';
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $keyword = isset($_GET['keyword']) ? trim($_GET['keyword']) : '';
    $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
    $limit = 10;
    $offset = ($page - 1) * $limit;

    $sql = "SELECT c.comment_id, c.content, c.created_at,
                   u.username, u.avatar,
                   m.movie_id, m.title AS movie_title
            FROM Comments c
            JOIN Users u ON u.user_id = c.user_id
            JOIN Movies m ON m.movie_id = c.movie_id
            WHERE 1=1";
    $params = [];
    if ($keyword !== '') {
        $sql .= " AND (c.content LIKE :kw OR u.username LIKE :kw OR m.title LIKE :kw)";
        $params[':kw'] = '%' . $keyword . '%';
    }
    $sql .= " ORDER BY c.created_at DESC OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY";

    $stmt = $conn->prepare($sql);
    foreach ($params as $k => $v) $stmt->bindValue($k, $v);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->execute();
    $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $countSql = "SELECT COUNT(*) AS total FROM Comments c
                 JOIN Users u ON u.user_id = c.user_id
                 JOIN Movies m ON m.movie_id = c.movie_id WHERE 1=1"
                 . ($keyword !== '' ? " AND (c.content LIKE :kw OR u.username LIKE :kw OR m.title LIKE :kw)" : "");
    $countStmt = $conn->prepare($countSql);
    if ($keyword !== '') $countStmt->bindValue(':kw', '%' . $keyword . '%');
    $countStmt->execute();
    $total = (int)$countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendJSON([
        "success" => true, "data" => $comments, "total" => $total,
        "page" => $page, "totalPages" => (int)ceil($total / $limit)
    ]);
}

if ($method === 'DELETE') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if ($id <= 0) sendJSON(["success" => false, "message" => "Thiếu comment_id"], 400);

    $stmt = $conn->prepare("DELETE FROM Comments WHERE comment_id = :id");
    $stmt->bindValue(':id', $id, PDO::PARAM_INT);
    $stmt->execute();

    sendJSON(["success" => true, "message" => "Đã xóa bình luận"]);
}

sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
