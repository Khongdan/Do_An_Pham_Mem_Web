<?php
/**
 * api/register.php
 * Chịu trách nhiệm:
 * 1. Nhận username, email, password từ frontend
 * 2. Validate dữ liệu (kiểm tra rỗng, định dạng email, độ dài mật khẩu)
 * 3. Kiểm tra username/email đã tồn tại chưa
 * 4. Hash password bằng password_hash() (BCRYPT)
 * 5. INSERT vào SQL Server bằng Prepared Statement
 */

require_once 'db.php';
startSecureSession();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
}

$input = json_decode(file_get_contents('php://input'), true);
$username = isset($input['username']) ? trim($input['username']) : '';
$email    = isset($input['email']) ? trim($input['email']) : '';
$password = isset($input['password']) ? $input['password'] : '';

// ---- Validate dữ liệu (server-side, không tin tưởng hoàn toàn vào JS client) ----
if ($username === '' || $email === '' || $password === '') {
    sendJSON(["success" => false, "message" => "Vui lòng điền đầy đủ thông tin"], 400);
}
if (mb_strlen($username) < 3 || mb_strlen($username) > 50) {
    sendJSON(["success" => false, "message" => "Username phải từ 3-50 ký tự"], 400);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendJSON(["success" => false, "message" => "Email không hợp lệ"], 400);
}
if (strlen($password) < 6) {
    sendJSON(["success" => false, "message" => "Mật khẩu phải có ít nhất 6 ký tự"], 400);
}

try {
    // Kiểm tra username hoặc email đã tồn tại
    $check = $conn->prepare("SELECT user_id FROM Users WHERE username = :username OR email = :email");
    $check->bindValue(':username', $username);
    $check->bindValue(':email', $email);
    $check->execute();

    if ($check->fetch()) {
        sendJSON(["success" => false, "message" => "Username hoặc Email đã được sử dụng"], 409);
    }

    // Hash password - KHÔNG BAO GIỜ lưu plain text
    $hash = password_hash($password, PASSWORD_BCRYPT);

    $stmt = $conn->prepare("
        INSERT INTO Users (username, email, password_hash, role)
        VALUES (:username, :email, :hash, 'user')
    ");
    $stmt->bindValue(':username', $username);
    $stmt->bindValue(':email', $email);
    $stmt->bindValue(':hash', $hash);
    $stmt->execute();

    sendJSON(["success" => true, "message" => "Đăng ký thành công! Vui lòng đăng nhập."]);
} catch (PDOException $e) {
    sendJSON(["success" => false, "message" => "Lỗi hệ thống: " . $e->getMessage()], 500);
}
