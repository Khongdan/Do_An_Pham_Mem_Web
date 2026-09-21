/* ============================================================
   PROFILE.JS
   Chịu trách nhiệm riêng cho profile.html:
   - Kiểm tra đăng nhập (nếu chưa -> hiện profileGuard)
   - Gọi api/profile.php để lấy thông tin + thống kê
   - Xử lý form cập nhật email/avatar
   - Xử lý đăng xuất (gọi api/logout.php)
   ============================================================ */

async function loadProfile() {
    try {
        const res = await fetch(`${API_BASE}/profile.php`);
        const json = await res.json();

        if (!json.success) {
            document.getElementById("profileGuard").style.display = "block";
            return;
        }

        const user = json.data;
        document.getElementById("profileContent").style.display = "block";
        document.getElementById("profileAvatar").src = user.avatar || "assets/images/avatar-default.png";
        document.getElementById("profileUsername").textContent = user.username;
        document.getElementById("profileJoined").textContent =
            "Tham gia từ " + new Date(user.created_at).toLocaleDateString("vi-VN");

        document.getElementById("statFavorites").textContent = user.favorite_count;
        document.getElementById("statWatched").textContent = user.watched_count;
        document.getElementById("statRatings").textContent = user.rating_count;

        document.getElementById("profileEmail").value = user.email;
        document.getElementById("profileAvatarUrl").value = user.avatar || "";
    } catch (err) {
        console.error("Lỗi tải hồ sơ:", err);
        document.getElementById("profileGuard").style.display = "block";
    }
}

function initProfileForm() {
    const form = document.getElementById("profileForm");
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const errorEl = document.getElementById("profileFormError");
        errorEl.textContent = "";

        const email = document.getElementById("profileEmail").value.trim();
        const avatar = document.getElementById("profileAvatarUrl").value.trim();

        try {
            const res = await fetch(`${API_BASE}/profile.php`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, avatar })
            });
            const json = await res.json();

            if (json.success) {
                showToast("Đã cập nhật hồ sơ!");
                loadProfile();
            } else {
                errorEl.textContent = json.message;
            }
        } catch (err) {
            errorEl.textContent = "Lỗi kết nối máy chủ.";
        }
    });
}

function initLogout() {
    document.getElementById("logoutBtn").addEventListener("click", async () => {
        try {
            await fetch(`${API_BASE}/logout.php`);
            showToast("Đã đăng xuất");
            setTimeout(() => window.location.href = "index.html", 500);
        } catch (err) {
            showToast("Lỗi khi đăng xuất", "error");
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    loadProfile();
    initProfileForm();
    initLogout();
});
