/* ============================================================
   ADMIN-SIDEBAR.JS
   Chịu trách nhiệm: sinh ra sidebar dùng chung cho MỌI trang admin,
   tránh lặp lại cùng một khối HTML ở 8 file khác nhau.
   Mỗi trang chỉ cần đặt <div id="adminSidebarMount" data-active="movies"></div>
   ============================================================ */

const ADMIN_MENU = [
    { key: "index",     href: "index.html",     label: "📊 Dashboard" },
    { key: "movies",    href: "movies.html",    label: "🎬 Quản lý phim" },
    { key: "genres",    href: "genres.html",    label: "🏷️ Thể loại" },
    { key: "actors",    href: "actors.html",    label: "🎭 Diễn viên" },
    { key: "directors", href: "directors.html", label: "🎥 Đạo diễn" },
    { key: "episodes",  href: "episodes.html",  label: "📺 Tập phim" },
    { key: "users",     href: "users.html",     label: "👤 Người dùng" },
    { key: "comments",  href: "comments.html",  label: "💬 Bình luận" }
];

function renderAdminSidebar() {
    const mount = document.getElementById("adminSidebarMount");
    if (!mount) return;

    const activeKey = mount.dataset.active;

    mount.innerHTML = `
        <a href="../index.html" class="navbar__logo admin-logo">Movie<span>Hub</span></a>
        <p class="admin-sidebar__tag">ADMIN PANEL</p>
        <nav class="admin-nav">
            ${ADMIN_MENU.map(item => `
                <a href="${item.href}" class="${item.key === activeKey ? "active" : ""}">${item.label}</a>
            `).join("")}
        </nav>
        <button class="btn btn--outline btn--block" id="adminLogoutBtn">Đăng xuất</button>
    `;

    initAdminLogout();
}

document.addEventListener("DOMContentLoaded", renderAdminSidebar);
