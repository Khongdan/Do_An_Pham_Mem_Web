<?php
/**
 * api/admin/upload.php
 * Chịu trách nhiệm DUY NHẤT: nhận file upload từ Admin (poster, banner, video phim,
 * video tập phim, ảnh diễn viên/đạo diễn) và lưu vào đúng thư mục trong assets/,
 * sau đó trả về đường dẫn tương đối để Admin lưu vào các trường poster/banner/video_url...
 *
 * Request: POST (multipart/form-data)
 * Params:
 *   - file        : file được upload (bắt buộc)
 *   - upload_type : "poster" | "banner" | "video_movie" | "video_episode" | "person"
 *   - movie_id    : bắt buộc khi upload_type = "video_episode" (để tạo thư mục con series/{movie_id}/)
 *
 * Response: JSON { success, path }  -- "path" là đường dẫn tương đối để lưu vào DB
 */

require_once 'guard.php';

// Với file rất lớn (video hàng GB), việc move_uploaded_file() có thể mất nhiều thời gian
// hơn giới hạn mặc định (thường 30 giây) -> tăng runtime tại đây.
// Lưu ý: điều này KHÔNG thay thế được upload_max_filesize/post_max_size trong php.ini
// (2 giá trị đó phải chỉnh trực tiếp trong php.ini vì PHP đọc chúng TRƯỚC khi script này chạy).
@ini_set('max_execution_time', '0');   // 0 = không giới hạn thời gian chạy script
@ini_set('memory_limit', '256M');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
}

if (!isset($_FILES['file'])) {
    // Trường hợp đặc biệt: nếu file vượt quá post_max_size trong php.ini,
    // PHP sẽ XÓA TRẮNG $_POST và $_FILES mà KHÔNG báo lỗi cụ thể nào cả.
    // Đây là nguyên nhân phổ biến nhất khi upload file rất lớn (như video 3GB) bị "im lặng thất bại".
    $contentLength = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($contentLength > 0 && empty($_POST) && empty($_FILES)) {
        sendJSON([
            "success" => false,
            "message" => "File quá lớn so với giới hạn post_max_size trong php.ini (PHP đã từ chối nhận toàn bộ request). "
                        . "Với file dung lượng lớn như video 3GB, hãy dùng cách copy file thủ công vào thư mục thay vì upload qua trình duyệt - xem README mục 6."
        ], 413);
    }
    sendJSON(["success" => false, "message" => "Không nhận được file nào từ trình duyệt"], 400);
}

// ---- Dịch mã lỗi upload của PHP thành thông báo cụ thể, dễ hiểu ----
// (Quan trọng với file lớn: UPLOAD_ERR_INI_SIZE/FORM_SIZE nghĩa là file vượt quá
//  giới hạn cấu hình trong php.ini, KHÔNG PHẢI lỗi code - phải tăng giới hạn trong php.ini)
$uploadErrorMessages = [
    UPLOAD_ERR_INI_SIZE   => "File vượt quá giới hạn upload_max_filesize trong php.ini. Hãy tăng upload_max_filesize và post_max_size rồi khởi động lại Apache (xem README mục 6).",
    UPLOAD_ERR_FORM_SIZE  => "File vượt quá giới hạn cho phép của form.",
    UPLOAD_ERR_PARTIAL    => "File chỉ được tải lên một phần - có thể do đường truyền bị gián đoạn khi upload file quá lớn. Hãy thử lại hoặc dùng cách copy file thủ công (xem README mục 6).",
    UPLOAD_ERR_NO_FILE    => "Không có file nào được chọn",
    UPLOAD_ERR_NO_TMP_DIR => "Máy chủ thiếu thư mục tạm để lưu file upload",
    UPLOAD_ERR_CANT_WRITE => "Máy chủ không thể ghi file tạm (kiểm tra quyền ghi ổ đĩa)",
    UPLOAD_ERR_EXTENSION  => "Một extension PHP đã chặn việc upload file này",
];

if ($_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    $code = $_FILES['file']['error'];
    $msg = $uploadErrorMessages[$code] ?? "Lỗi upload không xác định (mã lỗi $code)";
    sendJSON(["success" => false, "message" => $msg], 400);
}

$uploadType = $_POST['upload_type'] ?? '';
$movieId = isset($_POST['movie_id']) ? (int)$_POST['movie_id'] : 0;

// Thư mục gốc thật trên ổ đĩa (2 cấp trên api/admin/ chính là gốc project MovieHub/)
$projectRoot = realpath(__DIR__ . '/../../');

// ---- Cấu hình theo từng loại upload: thư mục lưu + phần mở rộng cho phép + dung lượng tối đa ----
$configs = [
    'poster'        => ['dir' => 'assets/images/posters', 'exts' => ['jpg', 'jpeg', 'png', 'webp'], 'maxSize' => 3 * 1024 * 1024],
    'banner'        => ['dir' => 'assets/images/banners', 'exts' => ['jpg', 'jpeg', 'png', 'webp'], 'maxSize' => 3 * 1024 * 1024],
    'person'        => ['dir' => 'assets/images/people',  'exts' => ['jpg', 'jpeg', 'png', 'webp'], 'maxSize' => 2 * 1024 * 1024],
    'video_movie'   => ['dir' => 'assets/videos/movies',  'exts' => ['mp4', 'webm'], 'maxSize' => 4096 * 1024 * 1024], // 4GB
    'video_episode' => ['dir' => 'assets/videos/series',  'exts' => ['mp4', 'webm'], 'maxSize' => 4096 * 1024 * 1024], // 4GB
];

if (!isset($configs[$uploadType])) {
    sendJSON(["success" => false, "message" => "upload_type không hợp lệ"], 400);
}

$config = $configs[$uploadType];
$file = $_FILES['file'];

// ---- Validate dung lượng ----
if ($file['size'] > $config['maxSize']) {
    $maxMB = round($config['maxSize'] / 1024 / 1024);
    sendJSON(["success" => false, "message" => "File vượt quá dung lượng cho phép ({$maxMB}MB)"], 400);
}

// ---- Validate phần mở rộng (không tin content-type do client gửi lên) ----
$ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
if (!in_array($ext, $config['exts'])) {
    sendJSON(["success" => false, "message" => "Định dạng file không được hỗ trợ (.$ext)"], 400);
}

// ---- Xác định thư mục đích (video_episode cần thư mục con theo movie_id) ----
$relativeDir = $config['dir'];
if ($uploadType === 'video_episode') {
    if ($movieId <= 0) {
        sendJSON(["success" => false, "message" => "Thiếu movie_id để lưu video tập phim"], 400);
    }
    $relativeDir .= '/' . $movieId;
}

$absoluteDir = $projectRoot . '/' . $relativeDir;
if (!is_dir($absoluteDir)) {
    mkdir($absoluteDir, 0755, true);
}

// ---- Đặt tên file an toàn, tránh trùng lặp và tránh ký tự lạ ----
$safeName = preg_replace('/[^a-zA-Z0-9_-]/', '-', pathinfo($file['name'], PATHINFO_FILENAME));
$fileName = $safeName . '-' . time() . '.' . $ext;

$destination = $absoluteDir . '/' . $fileName;
$relativePath = $relativeDir . '/' . $fileName;

if (!move_uploaded_file($file['tmp_name'], $destination)) {
    sendJSON(["success" => false, "message" => "Không thể lưu file lên máy chủ"], 500);
}

sendJSON(["success" => true, "message" => "Tải file thành công", "path" => $relativePath]);
