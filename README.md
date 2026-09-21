# MOVIEHUB – Website xem phim (Đồ án Lập trình Web)

Website xem phim demo xây dựng bằng **HTML5 thuần + CSS3 thuần + JavaScript thuần + PHP thuần + Microsoft SQL Server**. Không dùng framework, không dùng jQuery/Bootstrap/Tailwind.

---

## 1. YÊU CẦU MÔI TRƯỜNG

| Thành phần | Phiên bản đề xuất |
|---|---|
| Hệ điều hành | Windows 10/11 |
| Web server | XAMPP / Laragon (PHP 8.x + Apache) |
| Database | Microsoft SQL Server 2019+ (Express là đủ) |
| PHP Driver | `sqlsrv` + `pdo_sqlsrv` (Microsoft Drivers for PHP for SQL Server) |
| Trình quản lý DB | SQL Server Management Studio (SSMS) |

---

## 2. CÀI ĐẶT TỪNG BƯỚC

### Bước 1 — Cài SQL Server Driver cho PHP
1. Tải Microsoft Drivers for PHP for SQL Server tương ứng với phiên bản PHP đang dùng (ví dụ PHP 8.2 Thread Safe x64):
   `https://learn.microsoft.com/sql/connect/php/download-drivers-php-sql-server`
2. Giải nén, copy 2 file `php_sqlsrv_XX_ts_x64.dll` và `php_pdo_sqlsrv_XX_ts_x64.dll` vào thư mục `ext/` của PHP (ví dụ `C:\xampp\php\ext`).
3. Mở file `php.ini`, thêm 2 dòng:
   ```ini
   extension=php_sqlsrv_82_ts_x64
   extension=php_pdo_sqlsrv_82_ts_x64
   ```
4. Khởi động lại Apache. Kiểm tra bằng cách tạo file `info.php` chứa `<?php phpinfo();` và tìm "sqlsrv" trên trang hiển thị.

### Bước 2 — Tạo Database
1. Mở SQL Server Management Studio (SSMS), kết nối vào SQL Server local.
2. Mở file `database/database.sql`, nhấn **Execute** (F5).
3. Kiểm tra: Database `MovieHubDB` xuất hiện với 12 bảng và dữ liệu mẫu (18 phim, 10 thể loại...).

### Bước 3 — Cấu hình kết nối PHP
Mở file `api/db.php`, sửa 4 dòng cấu hình theo máy của bạn:
```php
$serverName = "localhost";        // hoặc "localhost\\SQLEXPRESS"
$database   = "MovieHubDB";
$username   = "sa";               // user SQL Server của bạn
$password   = "YourPassword123";  // mật khẩu SQL Server của bạn
```
> Nếu dùng Windows Authentication thay vì SQL Authentication, đổi DSN thành:
> `"sqlsrv:Server=$serverName;Database=$database;TrustServerCertificate=true"` và bỏ username/password khi tạo PDO (dùng driver hỗ trợ Windows Auth tương ứng).

### Bước 4 — Copy project vào thư mục web server
Copy toàn bộ thư mục `MovieHub/` vào `C:\xampp\htdocs\` (XAMPP) hoặc `C:\laragon\www\` (Laragon).

### Bước 5 — Chạy thử
1. Khởi động Apache (và SQL Server phải đang chạy).
2. Mở trình duyệt: `http://localhost/MovieHub/index.html`
3. Trang chủ sẽ tự động gọi `api/movies.php` để hiển thị phim.

---

## 3. TÀI KHOẢN DEMO

| Vai trò | Username | Password |
|---|---|---|
| Admin | `admin` | `123456` |
| User  | `nguyenvana` | `123456` |

Trang quản trị: `http://localhost/MovieHub/admin/index.html` (chỉ vào được khi đăng nhập bằng tài khoản có `role = admin`).

---

## 4. CÁC LỖI THƯỜNG GẶP

| Lỗi | Nguyên nhân | Cách khắc phục |
|---|---|---|
| `Could not find driver` | Chưa bật extension `pdo_sqlsrv` | Kiểm tra lại `php.ini`, restart Apache |
| `Login failed for user` | Sai username/password SQL Server | Kiểm tra lại `api/db.php` |
| Trang trắng, không có phim | Sai tên Database hoặc chưa chạy `database.sql` | Kiểm tra `MovieHubDB` đã tồn tại trong SSMS |
| Poster/banner không hiện | Chưa có ảnh thật trong `assets/images/` | Copy ảnh vào đúng tên file (poster1.jpg, banner1.jpg...) hoặc đổi cột `poster` trong bảng `Movies` |
| CORS / fetch lỗi | Mở file HTML trực tiếp bằng `file://` thay vì qua Apache | Luôn truy cập qua `http://localhost/...` |

---

## 5. NỘI DUNG CẦN NẮM ĐỂ BẢO VỆ ĐỒ ÁN

**Phân chia nhiệm vụ công nghệ:**
- HTML: cấu trúc trang (khung sườn cố định, không đổi khi có dữ liệu mới)
- CSS: toàn bộ giao diện, không dùng thư viện ngoài
- JavaScript: xử lý tương tác + gọi PHP qua `fetch()`, không chạm SQL Server
- PHP: nhận request, chạy Prepared Statement, trả JSON
- SQL Server: lưu trữ dữ liệu duy nhất

**Luồng dữ liệu 1 request điển hình (ví dụ tải trang chủ):**
```
index.html tải xong
  → js/home.js gọi fetch("api/movies.php?type=newest")
  → api/movies.php require api/db.php (mở kết nối PDO)
  → PHP build câu SQL bằng Prepared Statement, execute
  → SQL Server trả kết quả
  → PHP đóng gói thành JSON, echo ra
  → JavaScript nhận JSON, gọi renderMovieCard() để vẽ HTML
```

**Câu hỏi thường gặp khi bảo vệ:**
- *Session hoạt động thế nào?* → `session_start()` tạo cookie `PHPSESSID` phía client; server lưu `$_SESSION['user_id']`, `$_SESSION['role']` trong bộ nhớ/file session. Mỗi request sau đó, PHP đọc lại session để biết ai đang đăng nhập.
- *Prepared Statement là gì, tại sao chống SQL Injection?* → Câu SQL và dữ liệu được gửi tách biệt tới SQL Server; dữ liệu người dùng nhập không bao giờ được "diễn giải" như mã SQL, nên không thể chèn câu lệnh độc hại.
- *CRUD là gì?* → Create (INSERT), Read (SELECT), Update (UPDATE), Delete (DELETE) — 4 thao tác cơ bản với dữ liệu, thể hiện rõ nhất ở `api/admin/movies.php`.
- *Quan hệ 1-N ở đâu trong project?* → 1 `Users` có N `Comments`/`Ratings`/`Favorites`/`WatchHistory` (khóa ngoại `user_id` nằm ở bảng "N"). 1 `Movies` có N `Episodes`.
- *Quan hệ N-N ở đâu?* → `Movies` và `Genres` (qua bảng trung gian `MovieGenres`), `Movies` và `Actors` (qua `MovieActors`) — vì 1 phim có nhiều thể loại và 1 thể loại có nhiều phim.
- *Vì sao JS không được gọi thẳng SQL Server?* → JavaScript chạy trên trình duyệt của người dùng — nếu để JS chứa thông tin kết nối DB, bất kỳ ai cũng xem được (F12) và có thể tấn công trực tiếp vào database.

---

## 6. TÍNH NĂNG UPLOAD FILE THẬT (Poster, Banner, Video, Ảnh diễn viên/đạo diễn)

Từ bản cập nhật này, Admin có thể **upload file trực tiếp** thay vì phải tự tay copy file
vào thư mục rồi gõ đường dẫn. Áp dụng ở các trang:

- `admin/movies.html` → upload Poster, Banner, và **Video phim** (chỉ hiện khi chọn loại "Phim lẻ")
- `admin/episodes.html` → upload **Video tập phim** (tự động lưu vào đúng thư mục theo phim đang chọn)
- `admin/actors.html`, `admin/directors.html` → upload ảnh chân dung

Cơ chế: khi chọn file, JavaScript gọi ngay `api/admin/upload.php` (qua `fetch` + `FormData`),
PHP kiểm tra định dạng/dung lượng, lưu file vào đúng thư mục trong `assets/`, rồi trả về
đường dẫn để tự động điền vào ô text — admin vẫn có thể sửa tay đường dẫn nếu muốn dùng
file đã có sẵn trên server thay vì upload mới.

### Cấu trúc thư mục chứa nội dung

```
assets/
├── videos/
│   ├── movies/          -> video phim lẻ (vd: movies/movie-1.mp4)
│   ├── series/{id}/     -> video tập phim, chia theo movie_id (vd: series/10/ep-1.mp4)
│   └── demo.mp4         -> video dự phòng khi phim chưa có video thật
│
└── images/
    ├── posters/          -> poster phim (tỉ lệ dọc 2:3)
    ├── banners/          -> banner phim (tỉ lệ ngang, dùng cho Hero Banner)
    ├── avatars/          -> avatar người dùng
    └── people/           -> ảnh diễn viên & đạo diễn
```

Chi tiết định dạng/dung lượng cho phép xem trong `assets/videos/README.md` và `assets/images/README.md`.

### ⚠️ Quyền ghi thư mục (bắt buộc để upload hoạt động)

Thư mục `assets/videos/` và `assets/images/` (cùng các thư mục con) phải **cho phép PHP ghi file**:
- Windows (XAMPP/Laragon): thường không cần chỉnh gì thêm, nhưng nếu bị lỗi "Không thể lưu file lên máy chủ", hãy chuột phải vào thư mục `assets` → Properties → Security → cấp quyền **Write** cho user chạy Apache.
- Nếu dùng Linux: `chmod -R 755 assets/`

### Giới hạn dung lượng upload & cách nâng lên cho video lớn (vd: 3GB)

Mặc định `php.ini` chỉ cho upload vài MB (`upload_max_filesize = 2M`, `post_max_size = 8M`).
Project đã có sẵn file **`.htaccess`** ở thư mục gốc tự động nâng giới hạn này lên **4096MB (4GB)**
cho toàn bộ website — nếu server dùng XAMPP/Laragon (Apache + mod_php mặc định), bạn **không cần làm gì thêm**.

**Nếu vẫn bị lỗi "File vượt quá giới hạn upload_max_filesize..." khi upload video lớn:**
1. Kiểm tra `.htaccess` có nằm đúng ở thư mục gốc `MovieHub/.htaccess` không (file bắt đầu bằng dấu `.` nên có thể bị Windows Explorer ẩn đi — bật "Show hidden files" để kiểm tra).
2. Nếu vẫn không ăn, hãy sửa trực tiếp trong `php.ini` (tìm bằng `phpinfo()` xem PHP đang đọc `php.ini` nào):
   ```ini
   upload_max_filesize = 4096M
   post_max_size = 4096M
   max_execution_time = 0
   max_input_time = -1
   memory_limit = 512M
   ```
   Sau đó khởi động lại Apache.
3. Kiểm tra thêm `httpd.conf` (Apache) không giới hạn `LimitRequestBody` (mặc định XAMPP là không giới hạn, nên thường không cần đụng vào).

**⚠️ Lưu ý thực tế về việc upload video 3GB qua trình duyệt:**
Upload file dung lượng rất lớn (hàng GB) qua một request HTTP đơn (cách mà form upload thông thường dùng)
**vốn dĩ không ổn định** — dễ bị gián đoạn giữa chừng do mất mạng, tab trình duyệt bị treo, hoặc Apache/PHP
timeout dù đã tăng cấu hình. Đây là giới hạn của cách làm "upload 1 lần duy nhất" (không phải lỗi code),
các hệ thống lớn thường phải chia nhỏ file để upload (chunked/resumable upload) — nằm ngoài phạm vi đồ án.

**Vì vậy, với file video rất lớn (từ ~500MB trở lên, đặc biệt là 3GB), cách khuyến nghị và ổn định nhất là:**
1. Copy file video thủ công vào đúng thư mục:
   - Phim lẻ: `assets/videos/movies/`
   - Tập phim: `assets/videos/series/{movie_id}/` (tạo thư mục con theo đúng `movie_id` của phim đó nếu chưa có)
2. Vào `admin/movies.html` (hoặc `admin/episodes.html`), **gõ tay đường dẫn tương đối** vào ô text
   (không cần bấm nút chọn file), ví dụ: `assets/videos/movies/movie-1.mp4`
3. Bấm Lưu — hệ thống chỉ lưu đường dẫn text vào database, không cần upload lại qua trình duyệt.

Nút "chọn file để upload" trong admin vẫn hữu ích cho poster, banner, trailer, và các video có
dung lượng vừa phải (vài chục đến vài trăm MB) — nhưng với file cỡ 3GB, hãy dùng cách copy thủ công ở trên.



### Nếu bạn đã có database cũ (trước bản cập nhật này)

Cột `video_url` (bảng Movies) cần thiết cho tính năng này. Chạy file
`database/migration-add-columns.sql` trong SSMS để thêm cột mà không mất dữ liệu cũ.

---

## 7. GỢI Ý MỞ RỘNG (nếu còn thời gian)

- Thêm chức năng upload ảnh thật (hiện tại poster/banner là đường dẫn text, admin phải tự đặt ảnh vào `assets/images/`).
- Thêm phân trang cho bảng Admin Users/Comments đẹp hơn (đã có sẵn logic, chỉ cần style thêm).
- Thêm xác thực email khi đăng ký (gửi mail xác nhận).
- Thêm chức năng "quên mật khẩu".
