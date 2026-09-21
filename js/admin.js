/* ============================================================
   ADMIN.JS
   Chịu trách nhiệm dùng chung cho MỌI trang trong admin/:
   - Kiểm tra quyền Admin (gọi api/session-check.php)
   - Nếu không phải admin -> ẩn nội dung, hiện adminGuard
   - Xử lý nút Đăng xuất
   Các trang con (admin-dashboard.js, admin-movies.js...) chỉ chạy
   phần tải dữ liệu SAU KHI checkAdminAccess() xác nhận hợp lệ.
   ============================================================ */

// Lưu ý: các trang trong thư mục admin/ nên gọi API với đường dẫn "../api/..."
const ADMIN_API_BASE = "../api";
const ADMIN_ADMIN_API_BASE = "../api/admin";

async function checkAdminAccess() {
    try {
        const res = await fetch(`${ADMIN_API_BASE}/session-check.php`);
        const json = await res.json();

        if (json.success && json.loggedIn && json.user.role === "admin") {
            return true;
        }
    } catch (err) {
        console.error("Lỗi kiểm tra quyền admin:", err);
    }

    document.getElementById("adminGuard").style.display = "block";
    return false;
}

function initAdminLogout() {
    const btn = document.getElementById("adminLogoutBtn");
    if (!btn) return;
    btn.addEventListener("click", async () => {
        await fetch(`${ADMIN_API_BASE}/logout.php`);
        window.location.href = "../login.html";
    });
}

// ---------- HÀM UPLOAD FILE DÙNG CHUNG ----------
// Dùng cho mọi trang admin cần upload ảnh/video: gắn vào 1 input[type=file],
// tự động upload qua api/admin/upload.php và điền kết quả vào ô text tương ứng.
function bindAdminUpload(fileInputId, uploadType, targetTextInputId, statusId, extraFields = {}) {
    const fileInput = document.getElementById(fileInputId);
    if (!fileInput) return;

    fileInput.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        const statusEl = document.getElementById(statusId);
        if (!file) return;

        // Cảnh báo sớm với file rất lớn (vd video vài GB) - upload qua trình duyệt
        // dễ bị gián đoạn giữa chừng, nên khuyên dùng cách copy file thủ công thay thế.
        const fileSizeMB = file.size / 1024 / 1024;
        if (fileSizeMB > 500) {
            const proceed = confirm(
                `File này nặng ${(fileSizeMB / 1024).toFixed(2)}GB - upload qua trình duyệt với file lớn cỡ này ` +
                `dễ bị gián đoạn giữa chừng (mất mạng, treo tab, timeout).\n\n` +
                `Khuyến nghị: hãy Hủy, copy file này trực tiếp vào đúng thư mục trong assets/, ` +
                `rồi gõ tay đường dẫn vào ô text (xem README mục 6).\n\n` +
                `Bấm OK nếu vẫn muốn thử upload qua trình duyệt, hoặc Hủy để dùng cách copy thủ công.`
            );
            if (!proceed) {
                e.target.value = "";
                return;
            }
        }

        statusEl.textContent = "Đang tải lên... (file lớn có thể mất nhiều thời gian)";
        statusEl.className = "upload-status uploading";

        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_type", uploadType);
        Object.entries(extraFields).forEach(([key, value]) => formData.append(key, value));

        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/upload.php`, { method: "POST", body: formData });
            const json = await res.json();

            if (json.success) {
                document.getElementById(targetTextInputId).value = json.path;
                statusEl.textContent = "✓ Đã tải lên: " + json.path;
                statusEl.className = "upload-status success";
            } else {
                statusEl.textContent = json.message;
                statusEl.className = "upload-status error";
            }
        } catch (err) {
            statusEl.textContent = "Lỗi khi tải file lên máy chủ (có thể do file quá lớn bị gián đoạn giữa chừng). Hãy thử cách copy file thủ công - xem README mục 6.";
            statusEl.className = "upload-status error";
        }
    });
}

document.addEventListener("DOMContentLoaded", initAdminLogout);
