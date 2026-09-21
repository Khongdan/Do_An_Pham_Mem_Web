/* ============================================================
   FAVORITES.JS
   Chịu trách nhiệm riêng cho favorites.html:
   - Kiểm tra đăng nhập
   - Tải danh sách phim yêu thích (api/favorites.php GET không kèm movie_id)
   - Xử lý nút "bỏ yêu thích" trực tiếp trên card (DELETE)
   ============================================================ */

// Render movie-card có thêm nút remove (khác renderMovieCard mặc định trong main.js)
function renderFavoriteCard(movie) {
    const base = renderMovieCard(movie);
    // Chèn nút remove vào ngay sau div.movie-card mở đầu
    return base.replace(
        `<div class="movie-card__poster-wrap">`,
        `<button class="fav-remove-btn" data-movie-id="${movie.movie_id}" title="Bỏ yêu thích" onclick="event.stopPropagation(); removeFavorite(${movie.movie_id})">&times;</button>
         <div class="movie-card__poster-wrap">`
    ).replace(`class="movie-card"`, `class="movie-card fav-card"`);
}

async function loadFavorites() {
    const grid = document.getElementById("favoritesGrid");
    const guard = document.getElementById("favoriteGuard");
    const countEl = document.getElementById("favoriteCount");

    try {
        const res = await fetch(`${API_BASE}/favorites.php`);
        const json = await res.json();

        if (!json.success) {
            guard.style.display = "block";
            return;
        }

        grid.style.display = "grid";

        if (json.data.length === 0) {
            grid.innerHTML = `<p class="loading-text">Bạn chưa có phim yêu thích nào. <a href="movies.html" style="color:var(--primary)">Khám phá phim ngay &rarr;</a></p>`;
            countEl.textContent = "";
            return;
        }

        countEl.textContent = `${json.data.length} phim`;
        grid.innerHTML = json.data.map(renderFavoriteCard).join("");
    } catch (err) {
        console.error("Lỗi tải danh sách yêu thích:", err);
        guard.style.display = "block";
    }
}

async function removeFavorite(movieId) {
    try {
        const res = await fetch(`${API_BASE}/favorites.php?movie_id=${movieId}`, { method: "DELETE" });
        const json = await res.json();
        if (json.success) {
            showToast("Đã bỏ yêu thích");
            loadFavorites();
        } else {
            showToast(json.message, "error");
        }
    } catch (err) {
        showToast("Lỗi khi bỏ yêu thích", "error");
    }
}

document.addEventListener("DOMContentLoaded", loadFavorites);
