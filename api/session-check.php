<?php
/**
 * api/session-check.php
 * Chịu trách nhiệm: kiểm tra xem người dùng đã đăng nhập hay chưa (dựa vào Session).
 * Được navbar (js/main.js) gọi trên MỌI trang để hiển thị đúng trạng thái đăng nhập.
 */

require_once 'db.php';
startSecureSession();

if (isset($_SESSION['user_id'])) {
    // Kiểm tra lại status mới nhất trong DB - phòng trường hợp Admin vừa khóa
    // tài khoản này trong khi user vẫn đang có session hợp lệ trên trình duyệt.
    $check = $conn->prepare("SELECT status FROM Users WHERE user_id = :id");
    $check->bindValue(':id', $_SESSION['user_id'], PDO::PARAM_INT);
    $check->execute();
    $row = $check->fetch(PDO::FETCH_ASSOC);

    if (!$row || $row['status'] === 'banned') {
        $_SESSION = [];
        session_destroy();
        sendJSON(["success" => true, "loggedIn" => false, "banned" => true]);
    }

    sendJSON([
        "success"   => true,
        "loggedIn"  => true,
        "user" => [
            "user_id"  => $_SESSION['user_id'],
            "username" => $_SESSION['username'],
            "role"     => $_SESSION['role'],
            "avatar"   => $_SESSION['avatar'] ?? 'assets/images/avatar-default.png'
        ]
    ]);
} else {
    sendJSON(["success" => true, "loggedIn" => false]);
}
