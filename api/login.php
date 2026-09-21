<?php
/**
 * api/login.php
 * Chịu trách nhiệm:
 * 1. Nhận username + password từ frontend
 * 2. Kiểm tra trong SQL Server (Prepared Statement, chống SQL Injection)
 * 3. Xác thực mật khẩu bằng password_verify() (mật khẩu đã hash bằng BCRYPT)
 * 4. Tạo Session nếu đúng
 * 5. Trả kết quả JSON
 */

require_once 'db.php';
startSecureSession();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
}

$input = json_decode(file_get_contents('php://input'), true);
$username = isset($input['username']) ? trim($input['username']) : '';
$password = isset($input['password']) ? $input['password'] : '';

if ($username === '' || $password === '') {
    sendJSON(["success" => false, "message" => "Vui lòng nhập đầy đủ username và mật khẩu"], 400);
}

try {
    // Prepared Statement - KHÔNG nối chuỗi trực tiếp, chống SQL Injection
    $stmt = $conn->prepare("SELECT user_id, username, email, password_hash, avatar, role, status FROM Users WHERE username = :username");
    $stmt->bindValue(':username', $username);
    $stmt->execute();
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user || !password_verify($password, $user['password_hash'])) {
        sendJSON(["success" => false, "message" => "Tên đăng nhập hoặc mật khẩu không đúng"], 401);
    }

    if ($user['status'] === 'banned') {
        sendJSON(["success" => false, "message" => "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên."], 403);
    }

    // Tạo Session
    $_SESSION['user_id']  = $user['user_id'];
    $_SESSION['username'] = $user['username'];
    $_SESSION['role']     = $user['role'];
    $_SESSION['avatar']   = $user['avatar'];

    sendJSON([
        "success" => true,
        "message" => "Đăng nhập thành công",
        "user" => [
            "user_id"  => $user['user_id'],
            "username" => $user['username'],
            "role"     => $user['role']
        ]
    ]);
} catch (PDOException $e) {
    sendJSON(["success" => false, "message" => "Lỗi hệ thống: " . $e->getMessage()], 500);
}
