<?php
/**
 * api/logout.php
 * Chịu trách nhiệm: hủy Session hiện tại (đăng xuất).
 */

require_once 'db.php';
startSecureSession();

$_SESSION = [];
if (ini_get("session.use_cookies")) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000,
        $params["path"], $params["domain"], $params["secure"], $params["httponly"]
    );
}
session_destroy();

sendJSON(["success" => true, "message" => "Đã đăng xuất"]);
