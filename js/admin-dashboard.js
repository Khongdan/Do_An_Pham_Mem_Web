/* ============================================================
   ADMIN-DASHBOARD.JS
   Chịu trách nhiệm riêng cho admin/index.html:
   - Gọi api/admin/dashboard.php
   - Render số liệu tổng quan, biểu đồ thanh (CSS, không dùng Chart.js),
     danh sách phim mới, user mới.
   ============================================================ */

async function loadDashboard() {
    const hasAccess = await checkAdminAccess();
    if (!hasAccess) return;

    document.getElementById("dashboardContent").style.display = "block";

    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/dashboard.php`);
        const json = await res.json();

        if (!json.success) {
            showToast(json.message, "error");
            return;
        }

        const { stats, newest_movies, popular_movies, newest_users } = json.data;

        document.getElementById("totalMovies").textContent = stats.total_movies;
        document.getElementById("totalUsers").textContent = stats.total_users;
        document.getElementById("totalViews").textContent = formatNumber(stats.total_views);
        document.getElementById("totalComments").textContent = stats.total_comments;
        document.getElementById("totalRatings").textContent = stats.total_ratings;

        renderPopularChart(popular_movies);
        renderNewestMovies(newest_movies);
        renderNewestUsers(newest_users);
    } catch (err) {
        console.error("Lỗi tải dashboard:", err);
        showToast("Không thể tải dữ liệu dashboard", "error");
    }
}

// ---------- Biểu đồ thanh tự xây bằng HTML/CSS ----------
function renderPopularChart(movies) {
    const chart = document.getElementById("popularChart");
    if (movies.length === 0) {
        chart.innerHTML = `<p class="loading-text">Chưa có dữ liệu.</p>`;
        return;
    }

    const maxViews = Math.max(...movies.map(m => m.views), 1);

    chart.innerHTML = movies.map(m => `
        <div class="bar-chart__row">
            <span class="bar-chart__label" title="${m.title}">${m.title}</span>
            <div class="bar-chart__track">
                <div class="bar-chart__fill" style="width:${(m.views / maxViews * 100).toFixed(1)}%"></div>
            </div>
            <span class="bar-chart__value">${formatNumber(m.views)}</span>
        </div>
    `).join("");
}

function renderNewestMovies(movies) {
    const list = document.getElementById("newestMoviesList");
    if (movies.length === 0) {
        list.innerHTML = `<li>Chưa có phim nào.</li>`;
        return;
    }
    list.innerHTML = movies.map(m => `
        <li>
            <img src="${m.poster || '../assets/images/poster-placeholder.jpg'}" alt="${m.title}">
            <div class="admin-mini-list__info">
                <span>${m.title}</span>
                <span class="admin-mini-list__sub">${m.release_year} • ${new Date(m.created_at).toLocaleDateString("vi-VN")}</span>
            </div>
        </li>
    `).join("");
}

function renderNewestUsers(users) {
    const list = document.getElementById("newestUsersList");
    if (users.length === 0) {
        list.innerHTML = `<li>Chưa có user nào.</li>`;
        return;
    }
    list.innerHTML = users.map(u => `
        <li>
            <img class="mini-avatar" src="${u.avatar || '../assets/images/avatar-default.png'}" alt="${u.username}">
            <div class="admin-mini-list__info">
                <span>${u.username}</span>
                <span class="admin-mini-list__sub">${u.email} • ${new Date(u.created_at).toLocaleDateString("vi-VN")}</span>
            </div>
        </li>
    `).join("");
}

document.addEventListener("DOMContentLoaded", loadDashboard);
