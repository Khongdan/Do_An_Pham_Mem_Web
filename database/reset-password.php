<?php
/**
 * database/reset-password.php
 *
 * CÔNG CỤ HỖ TRỢ - không phải một phần API chính thức của MovieHub.
 * Dùng khi bạn không đăng nhập được vì nghi ngờ password_hash trong DB bị sai/lệch.
 *
 * Công cụ này KHÔNG dùng hash viết tay - nó gọi trực tiếp password_hash() của PHP
 * ngay tại thời điểm bạn bấm nút, nên hash sinh ra CHẮC CHẮN khớp với password_verify()
 * ở api/login.php (vì cùng một PHP, cùng một máy chủ tạo ra).
 *
 * CÁCH DÙNG:
 * 1. Mở trình duyệt: http://localhost/MovieHub/database/reset-password.php
 * 2. Nhập username (vd: admin) và mật khẩu mới muốn đặt.
 * 3. Bấm "Đặt lại mật khẩu".
 * 4. Quay lại login.html và đăng nhập bằng mật khẩu vừa đặt.
 *
 * ⚠️ LƯU Ý BẢO MẬT: Đây là công cụ demo cho đồ án sinh viên.
 * Sau khi dùng xong, bạn NÊN XÓA file này hoặc đổi tên đi trước khi nộp bài / triển khai thật,
 * vì bất kỳ ai truy cập được URL này đều có thể đổi mật khẩu của người khác.
 */

require_once __DIR__ . '/../api/db.php';

$message = '';
$messageType = ''; // 'success' hoặc 'error'

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $newPassword = $_POST['new_password'] ?? '';

    if ($username === '' || $newPassword === '') {
        $message = 'Vui lòng nhập đầy đủ username và mật khẩu mới.';
        $messageType = 'error';
    } elseif (strlen($newPassword) < 6) {
        $message = 'Mật khẩu mới phải có ít nhất 6 ký tự.';
        $messageType = 'error';
    } else {
        try {
            $check = $conn->prepare("SELECT user_id, role FROM Users WHERE username = :username");
            $check->bindValue(':username', $username);
            $check->execute();
            $user = $check->fetch(PDO::FETCH_ASSOC);

            if (!$user) {
                $message = "Không tìm thấy user với username \"$username\".";
                $messageType = 'error';
            } else {
                // Đây là điểm mấu chốt: hash được PHP tự sinh ra ngay lúc này,
                // không copy/paste từ đâu cả => luôn khớp với password_verify().
                $newHash = password_hash($newPassword, PASSWORD_BCRYPT);

                $update = $conn->prepare("UPDATE Users SET password_hash = :hash WHERE username = :username");
                $update->bindValue(':hash', $newHash);
                $update->bindValue(':username', $username);
                $update->execute();

                $message = "Đã đặt lại mật khẩu cho \"$username\" (role: {$user['role']}) thành công! Hãy quay lại trang đăng nhập.";
                $messageType = 'success';
            }
        } catch (PDOException $e) {
            $message = 'Lỗi kết nối/truy vấn database: ' . $e->getMessage();
            $messageType = 'error';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<title>Công cụ đặt lại mật khẩu - MovieHub</title>
<style>
    body { font-family: Segoe UI, Arial, sans-serif; background:#0f0f0f; color:#fff; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; }
    .box { background:#181818; border:1px solid #2a2a2a; border-radius:8px; padding:32px; width:100%; max-width:420px; }
    h1 { font-size:20px; margin-bottom:6px; }
    p.sub { color:#aaa; font-size:13px; margin-bottom:22px; }
    label { display:block; font-size:13px; color:#aaa; margin-bottom:6px; }
    input { width:100%; padding:10px 12px; margin-bottom:16px; background:#1f1f1f; border:1px solid #2a2a2a; border-radius:6px; color:#fff; font-size:14px; box-sizing:border-box; }
    button { width:100%; padding:11px; background:#e50914; border:none; border-radius:6px; color:#fff; font-weight:600; cursor:pointer; font-size:14px; }
    button:hover { background:#b0060f; }
    .msg { padding:10px 14px; border-radius:6px; font-size:13px; margin-bottom:18px; }
    .msg.success { background:rgba(46,204,113,0.15); color:#2ecc71; }
    .msg.error { background:rgba(229,9,20,0.15); color:#ff6169; }
    .warn { margin-top:20px; font-size:12px; color:#777; line-height:1.6; }
</style>
</head>
<body>
    <div class="box">
        <h1>🔑 Đặt lại mật khẩu</h1>
        <p class="sub">Công cụ hỗ trợ đồ án - sinh hash trực tiếp bằng PHP, đảm bảo luôn khớp.</p>

        <?php if ($message): ?>
            <div class="msg <?= $messageType ?>"><?= htmlspecialchars($message) ?></div>
        <?php endif; ?>

        <form method="POST">
            <label for="username">Username</label>
            <input type="text" id="username" name="username" placeholder="admin" required>

            <label for="new_password">Mật khẩu mới</label>
            <input type="text" id="new_password" name="new_password" placeholder="Ít nhất 6 ký tự" required>

            <button type="submit">Đặt lại mật khẩu</button>
        </form>

        <p class="warn">
            ⚠️ Đây là công cụ demo cho đồ án. Sau khi đăng nhập được, hãy xóa file này
            (<code>database/reset-password.php</code>) để không ai khác đổi được mật khẩu qua URL này.
        </p>
    </div>
</body>
</html>
