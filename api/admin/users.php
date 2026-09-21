<?php
/**
 * api/admin/users.php
 * Chịu trách nhiệm: liệt kê user, đổi vai trò (user/admin), khóa/mở khóa tài khoản, xóa user.
 * KHÔNG cho phép admin tự xóa, tự hạ quyền, hoặc tự khóa chính mình
 * (tránh tình huống hệ thống mất hết tài khoản admin còn hoạt động).
 *
 * GET ?keyword=&page=        -> danh sách user (tìm kiếm + phân trang)
 * PUT { user_id, role }      -> đổi vai trò (user/admin)
 * PUT { user_id, status }    -> khóa/mở khóa tài khoản (active/banned)
 * DELETE ?id=xx              -> xóa user
 */

require_once 'guard.php';
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $keyword = isset($_GET['keyword']) ? trim($_GET['keyword']) : '';
    $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
    $limit = 10;
    $offset = ($page - 1) * $limit;

    $sql = "SELECT user_id, username, email, avatar, role, status, created_at,
                   (SELECT COUNT(*) FROM Favorites f WHERE f.user_id = u.user_id) AS favorite_count,
                   (SELECT COUNT(*) FROM Comments c WHERE c.user_id = u.user_id) AS comment_count
            FROM Users u WHERE 1=1";
    $params = [];
    if ($keyword !== '') {
        $sql .= " AND (username LIKE :kw OR email LIKE :kw)";
        $params[':kw'] = '%' . $keyword . '%';
    }
    $sql .= " ORDER BY created_at DESC OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY";

    $stmt = $conn->prepare($sql);
    foreach ($params as $k => $v) $stmt->bindValue($k, $v);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->execute();
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $countSql = "SELECT COUNT(*) AS total FROM Users WHERE 1=1" . ($keyword !== '' ? " AND (username LIKE :kw OR email LIKE :kw)" : "");
    $countStmt = $conn->prepare($countSql);
    if ($keyword !== '') $countStmt->bindValue(':kw', '%' . $keyword . '%');
    $countStmt->execute();
    $total = (int)$countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendJSON([
        "success" => true, "data" => $users, "total" => $total,
        "page" => $page, "totalPages" => (int)ceil($total / $limit)
    ]);
}

if ($method === 'PUT') {
    $input = json_decode(file_get_contents('php://input'), true);
    $userId = isset($input['user_id']) ? (int)$input['user_id'] : 0;

    if ($userId <= 0) {
        sendJSON(["success" => false, "message" => "Thiếu user_id"], 400);
    }
    if ($userId === (int)$_SESSION['user_id']) {
        sendJSON(["success" => false, "message" => "Không thể tự thay đổi tài khoản đang đăng nhập"], 400);
    }

    // ---- Đổi vai trò (role) ----
    if (isset($input['role'])) {
        if (!in_array($input['role'], ['user', 'admin'])) {
            sendJSON(["success" => false, "message" => "Vai trò không hợp lệ"], 400);
        }
        $stmt = $conn->prepare("UPDATE Users SET role = :role WHERE user_id = :id");
        $stmt->bindValue(':role', $input['role']);
        $stmt->bindValue(':id', $userId, PDO::PARAM_INT);
        $stmt->execute();

        sendJSON(["success" => true, "message" => "Đã cập nhật vai trò người dùng"]);
    }

    // ---- Khóa / Mở khóa tài khoản (status) ----
    if (isset($input['status'])) {
        if (!in_array($input['status'], ['active', 'banned'])) {
            sendJSON(["success" => false, "message" => "Trạng thái không hợp lệ"], 400);
        }
        $stmt = $conn->prepare("UPDATE Users SET status = :status WHERE user_id = :id");
        $stmt->bindValue(':status', $input['status']);
        $stmt->bindValue(':id', $userId, PDO::PARAM_INT);
        $stmt->execute();

        $message = $input['status'] === 'banned' ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản";
        sendJSON(["success" => true, "message" => $message]);
    }

    sendJSON(["success" => false, "message" => "Không có dữ liệu nào để cập nhật"], 400);
}

if ($method === 'DELETE') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if ($id <= 0) sendJSON(["success" => false, "message" => "Thiếu user_id"], 400);

    if ($id === (int)$_SESSION['user_id']) {
        sendJSON(["success" => false, "message" => "Không thể tự xóa tài khoản đang đăng nhập"], 400);
    }

    $stmt = $conn->prepare("DELETE FROM Users WHERE user_id = :id");
    $stmt->bindValue(':id', $id, PDO::PARAM_INT);
    $stmt->execute();

    sendJSON(["success" => true, "message" => "Đã xóa người dùng"]);
}

sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
