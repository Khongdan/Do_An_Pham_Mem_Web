/* ============================================================
   MAIN.JS
   Xử lý các tương tác dùng chung trên MỌI trang:
   - Mobile menu (hamburger)
   - Search box (gọi api/search.php)
   - Trạng thái đăng nhập trên navbar (đọc session qua API)
   - Hàm tiện ích dùng chung (renderMovieCard, formatNumber, showToast...)
   ============================================================ */

// ---------- CẤU HÌNH CHUNG ----------
const API_BASE = "api"; // Thư mục chứa các file PHP API

// ---------- 1. MOBILE MENU ----------
function initMobileMenu() {
    const menuBtn = document.getElementById("menuBtn");
    const navLinks = document.getElementById("navbarLinks");
    if (!menuBtn || !navLinks) return;

    menuBtn.addEventListener("click", () => {
        navLinks.classList.toggle("active");
        menuBtn.classList.toggle("active");
    });

    // Đóng menu khi click ra ngoài (trên mobile)
    document.addEventListener("click", (e) => {
        if (!navLinks.contains(e.target) && !menuBtn.contains(e.target)) {
            navLinks.classList.remove("active");
        }
    });
}

// ---------- 2. SEARCH BOX (Navbar) ----------
function initSearchBox() {
    const searchInput = document.getElementById("searchInput");
    const searchBtn = document.getElementById("searchBtn");
    const searchResults = document.getElementById("searchResults");
    if (!searchInput || !searchResults) return;

    let debounceTimer = null;

    async function doSearch() {
        const keyword = searchInput.value.trim();
        if (keyword.length < 2) {
            searchResults.classList.remove("active");
            searchResults.innerHTML = "";
            return;
        }

        try {
            const res = await fetch(`${API_BASE}/search.php?keyword=${encodeURIComponent(keyword)}`);
            const json = await res.json();

            if (json.success && json.data.length > 0) {
                searchResults.innerHTML = json.data.map(movie => `
                    <a class="search-result-item" href="movie-detail.html?id=${movie.movie_id}">
                        <img src="${movie.poster || 'assets/images/poster-placeholder.jpg'}" alt="${movie.title}">
                        <div class="search-result-item__info">
                            <h5>${movie.title}</h5>
                            <span>${movie.release_year} • ${movie.genres || ""}</span>
                        </div>
                    </a>
                `).join("");
            } else {
                searchResults.innerHTML = `<div class="search-empty">Không tìm thấy phim phù hợp.</div>`;
            }
            searchResults.classList.add("active");
        } catch (err) {
            console.error("Lỗi tìm kiếm:", err);
        }
    }

    searchInput.addEventListener("input", () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(doSearch, 350);
    });

    searchBtn?.addEventListener("click", doSearch);

    searchInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            window.location.href = `movies.html?search=${encodeURIComponent(searchInput.value.trim())}`;
        }
    });

    // Ẩn kết quả khi click ra ngoài
    document.addEventListener("click", (e) => {
        const wrapper = document.querySelector(".navbar__search");
        if (wrapper && !wrapper.contains(e.target)) {
            searchResults.classList.remove("active");
        }
    });
}

// ---------- 3. TRẠNG THÁI ĐĂNG NHẬP TRÊN NAVBAR (Avatar tròn + Dropdown menu) ----------
async function initAuthState() {
    const authBox = document.getElementById("navbarAuth");
    if (!authBox) return;

    try {
        const res = await fetch(`${API_BASE}/session-check.php`);
        const json = await res.json();

        if (json.success && json.loggedIn) {
            renderUserAvatarMenu(authBox, json.user);
        }
        // Nếu chưa đăng nhập, giữ nguyên nút Đăng nhập/Đăng ký mặc định trong HTML
    } catch (err) {
        // Nếu API chưa sẵn sàng (ví dụ đang test tĩnh HTML), bỏ qua lỗi im lặng
        console.warn("Không thể kiểm tra trạng thái đăng nhập:", err);
    }
}

// Render avatar tròn ở góc navbar + menu thả xuống khi click.
// Menu khác nhau tùy vai trò: Admin có thêm lối vào trang Quản trị,
// User thường chỉ có "Trang cá nhân" (kèm mô tả ngắn) và "Đăng xuất".
function renderUserAvatarMenu(authBox, user) {
    const avatarSrc = user.avatar || "assets/images/avatar-default.png";
    const isAdmin = user.role === "admin";

    const adminMenuItem = isAdmin ? `
        <a href="admin/index.html" class="navbar__dropdown-item">
            <span class="navbar__dropdown-icon">🛠️</span>
            <div>
                <span class="navbar__dropdown-title">Quản trị hệ thống</span>
                <span class="navbar__dropdown-desc">Quản lý phim, người dùng, bình luận...</span>
            </div>
        </a>
        <div class="navbar__dropdown-divider"></div>
    ` : "";

    authBox.innerHTML = `
        <div class="navbar__user" id="navbarUser">
            <img src="${avatarSrc}" alt="${user.username}">
            <span>${user.username}</span>
            ${isAdmin ? '<span class="navbar__admin-badge">Admin</span>' : ""}
            <svg class="navbar__user-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>

            <div class="navbar__dropdown" id="navbarDropdown">
                <div class="navbar__dropdown-header">
                    <img src="${avatarSrc}" alt="${user.username}">
                    <div>
                        <strong>${user.username}</strong>
                        <span>${isAdmin ? "Quản trị viên" : "Thành viên"}</span>
                    </div>
                </div>
                <div class="navbar__dropdown-divider"></div>

                ${adminMenuItem}

                <a href="profile.html" class="navbar__dropdown-item">
                    <span class="navbar__dropdown-icon">👤</span>
                    <div>
                        <span class="navbar__dropdown-title">Trang cá nhân</span>
                        <span class="navbar__dropdown-desc">Hồ sơ, phim yêu thích, lịch sử xem</span>
                    </div>
                </a>

                <div class="navbar__dropdown-divider"></div>

                <button type="button" class="navbar__dropdown-item navbar__dropdown-item--danger" id="navbarLogoutBtn">
                    <span class="navbar__dropdown-icon">🚪</span>
                    <span class="navbar__dropdown-title">Đăng xuất</span>
                </button>
            </div>
        </div>
    `;

    const userWrap = document.getElementById("navbarUser");
    const dropdown = document.getElementById("navbarDropdown");

    // Bật/tắt dropdown khi click vào avatar (không cho click bên trong dropdown làm đóng ngay)
    userWrap.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.classList.toggle("active");
        userWrap.classList.toggle("open");
    });

    // Đóng dropdown khi click ra ngoài
    document.addEventListener("click", (e) => {
        if (!userWrap.contains(e.target)) {
            dropdown.classList.remove("active");
            userWrap.classList.remove("open");
        }
    });

    // Xử lý đăng xuất ngay tại navbar (không cần vào trang profile mới đăng xuất được)
    document.getElementById("navbarLogoutBtn").addEventListener("click", async (e) => {
        e.stopPropagation();
        try {
            await fetch(`${API_BASE}/logout.php`);
            showToast("Đã đăng xuất");
            setTimeout(() => window.location.href = "index.html", 500);
        } catch (err) {
            showToast("Lỗi khi đăng xuất", "error");
        }
    });
}

// ---------- 4. HÀM DÙNG CHUNG: RENDER MOVIE CARD ----------
function renderMovieCard(movie) {
    const rating = parseFloat(movie.rating || 0).toFixed(1);
    const poster = movie.poster || "assets/images/poster-placeholder.jpg";

    return `
        <div class="movie-card" onclick="window.location.href='movie-detail.html?id=${movie.movie_id}'">
            <div class="movie-card__poster-wrap">
                <img src="${poster}" alt="${movie.title}" loading="lazy">
                <span class="movie-card__rating">★ ${rating}</span>
                <div class="movie-card__overlay">
                    <span class="movie-card__play">&#9658;</span>
                </div>
            </div>
            <div class="movie-card__body">
                <h3 class="movie-card__title">${movie.title}</h3>
                <div class="movie-card__meta">
                    <span>${movie.release_year}</span>
                    <span>${movie.type === "series" ? "Phim bộ" : "Phim lẻ"}</span>
                </div>
            </div>
        </div>
    `;
}

// ---------- 5. HÀM TIỆN ÍCH: ĐỊNH DẠNG SỐ (lượt xem) ----------
function formatNumber(num) {
    num = parseInt(num || 0);
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
    if (num >= 1000) return (num / 1000).toFixed(1) + "K";
    return num.toString();
}

// ---------- 6. HÀM TIỆN ÍCH: LẤY QUERY STRING PARAM ----------
function getQueryParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
}

// ---------- 7. TOAST THÔNG BÁO ĐƠN GIẢN ----------
function showToast(message, type = "info") {
    let toast = document.getElementById("globalToast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "globalToast";
        toast.style.cssText = `
            position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%) translateY(20px);
            background-color: #181818; color: #fff; padding: 12px 22px; border-radius: 8px;
            border-left: 4px solid #e50914; font-size: 14px; z-index: 2000; opacity: 0;
            transition: all 0.3s ease; box-shadow: 0 8px 20px rgba(0,0,0,0.5);
        `;
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.borderLeftColor = type === "error" ? "#e50914" : "#2ecc71";
    requestAnimationFrame(() => {
        toast.style.opacity = "1";
        toast.style.transform = "translateX(-50%) translateY(0)";
    });
    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateX(-50%) translateY(20px)";
    }, 2500);
}

// ---------- 9. CHỐNG TRANG "CŨ" KHI BẤM NÚT BACK CỦA TRÌNH DUYỆT ----------
// Một số trình duyệt lưu lại toàn bộ trang (kể cả HTML đã render) vào bộ nhớ đệm
// (bfcache) khi người dùng rời trang, và khi bấm Back sẽ khôi phục nguyên trạng
// đó mà KHÔNG chạy lại JavaScript/fetch - khiến phim vừa thêm ở Admin không hiện ra
// dù đã "F5" theo cách thông thường. Buộc tải lại trang trong trường hợp này.
window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
        window.location.reload();
    }
});

// ---------- 10. KHỞI CHẠY KHI TRANG TẢI XONG ----------
document.addEventListener("DOMContentLoaded", () => {
    initMobileMenu();
    initSearchBox();
    initAuthState();
});
