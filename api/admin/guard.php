<?php
/**
 * api/admin/guard.php
 * Chịu trách nhiệm DUY NHẤT: kiểm tra người dùng đã đăng nhập VÀ có role = 'admin'.
 * Mọi file trong api/admin/*.php đều require_once file này TRƯỚC khi xử lý logic,
 * đảm bảo không ai truy cập được API quản trị nếu không phải Admin.
 */

require_once __DIR__ . '/../db.php';
startSecureSession();

if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'admin') {
    sendJSON(["success" => false, "message" => "Bạn không có quyền truy cập chức năng này"], 403);
}

// Kiểm tra lại status mới nhất - phòng trường hợp tài khoản admin này vừa bị khóa
$statusCheck = $conn->prepare("SELECT status FROM Users WHERE user_id = :id");
$statusCheck->bindValue(':id', $_SESSION['user_id'], PDO::PARAM_INT);
$statusCheck->execute();
$row = $statusCheck->fetch(PDO::FETCH_ASSOC);

if (!$row || $row['status'] === 'banned') {
    $_SESSION = [];
    session_destroy();
    sendJSON(["success" => false, "message" => "Tài khoản của bạn đã bị khóa"], 403);
}
