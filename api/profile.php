<?php
/**
 * api/profile.php
 * Chịu trách nhiệm:
 * GET  -> trả thông tin hồ sơ của user hiện tại (username, email, avatar,
 *         ngày đăng ký, số phim yêu thích, số phim đã xem)
 * POST -> cập nhật avatar / email (demo đơn giản, chỉ cho đổi email + avatar URL)
 */

require_once 'db.php';
startSecureSession();

if (!isset($_SESSION['user_id'])) {
    sendJSON(["success" => false, "message" => "Bạn cần đăng nhập"], 401);
}

$userId = $_SESSION['user_id'];
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $conn->prepare("SELECT user_id, username, email, avatar, created_at FROM Users WHERE user_id = :id");
    $stmt->bindValue(':id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) sendJSON(["success" => false, "message" => "Không tìm thấy người dùng"], 404);

    $favCount = $conn->prepare("SELECT COUNT(*) AS total FROM Favorites WHERE user_id = :id");
    $favCount->bindValue(':id', $userId, PDO::PARAM_INT);
    $favCount->execute();
    $user['favorite_count'] = (int)$favCount->fetch(PDO::FETCH_ASSOC)['total'];

    $watchCount = $conn->prepare("SELECT COUNT(DISTINCT movie_id) AS total FROM WatchHistory WHERE user_id = :id");
    $watchCount->bindValue(':id', $userId, PDO::PARAM_INT);
    $watchCount->execute();
    $user['watched_count'] = (int)$watchCount->fetch(PDO::FETCH_ASSOC)['total'];

    $ratingCount = $conn->prepare("SELECT COUNT(*) AS total FROM Ratings WHERE user_id = :id");
    $ratingCount->bindValue(':id', $userId, PDO::PARAM_INT);
    $ratingCount->execute();
    $user['rating_count'] = (int)$ratingCount->fetch(PDO::FETCH_ASSOC)['total'];

    sendJSON(["success" => true, "data" => $user]);
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $email = isset($input['email']) ? trim($input['email']) : '';
    $avatar = isset($input['avatar']) ? trim($input['avatar']) : '';

    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        sendJSON(["success" => false, "message" => "Email không hợp lệ"], 400);
    }

    // Kiểm tra email đã dùng bởi user khác chưa
    $check = $conn->prepare("SELECT user_id FROM Users WHERE email = :email AND user_id != :id");
    $check->bindValue(':email', $email);
    $check->bindValue(':id', $userId, PDO::PARAM_INT);
    $check->execute();
    if ($check->fetch()) {
        sendJSON(["success" => false, "message" => "Email đã được sử dụng bởi tài khoản khác"], 409);
    }

    $sql = "UPDATE Users SET email = :email" . ($avatar !== '' ? ", avatar = :avatar" : "") . " WHERE user_id = :id";
    $stmt = $conn->prepare($sql);
    $stmt->bindValue(':email', $email);
    if ($avatar !== '') $stmt->bindValue(':avatar', $avatar);
    $stmt->bindValue(':id', $userId, PDO::PARAM_INT);
    $stmt->execute();

    if ($avatar !== '') $_SESSION['avatar'] = $avatar;

    sendJSON(["success" => true, "message" => "Đã cập nhật hồ sơ"]);
}

sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
