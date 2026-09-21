<?php
/**
 * db.php
 * Chịu trách nhiệm DUY NHẤT: kết nối đến SQL Server (MovieHubDB).
 * Không xử lý logic nghiệp vụ, không in HTML.
 */

// ==== CẤU HÌNH KẾT NỐI - chỉnh lại theo máy của bạn ====
$serverName = "DESKTOP-KD06";       // hoặc "localhost\\SQLEXPRESS"
$database   = "MovieHubDB";
$username   = "DoAn";              // user SQL Server
$password   = "Khongdan@2006"; // mật khẩu SQL Server

// Dùng driver sqlsrv thông qua PDO
try {
    $dsn = "sqlsrv:Server=$serverName;Database=$database";
    $conn = new PDO($dsn, $username, $password);
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    header('Content-Type: application/json; charset=utf-8');
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Không thể kết nối cơ sở dữ liệu: " . $e->getMessage()
    ]);
    exit;
}

/**
 * Hàm tiện ích: trả JSON và kết thúc script
 * Luôn tắt cache (Cache-Control: no-store) để đảm bảo dữ liệu trả về
 * luôn là mới nhất - tránh tình trạng thêm/sửa/xóa phim ở Admin xong
 * nhưng trang ngoài web vẫn hiển thị dữ liệu cũ do trình duyệt cache lại response.
 */
function sendJSON($data, $statusCode = 200)
{
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
    http_response_code($statusCode);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Hàm tiện ích: bắt đầu session an toàn (chỉ start nếu chưa start)
 */
function startSecureSession()
{
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
}
