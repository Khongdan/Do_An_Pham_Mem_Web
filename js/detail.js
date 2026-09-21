/* ============================================================
   DETAIL.JS
   Chịu trách nhiệm riêng cho movie-detail.html:
   - Lấy movie_id từ URL, gọi api/movie-detail.php
   - Render toàn bộ thông tin phim từ <template>
   - Xử lý rating (click sao), favorite, bình luận (thêm/xóa)
   ============================================================ */

let currentMovie = null;
let currentUserRating = 0;
let commentToDelete = null;

// ---------- 1. LẤY movie_id TỪ URL VÀ TẢI DỮ LIỆU ----------
async function loadMovieDetail() {
    const movieId = getQueryParam("id");
    const content = document.getElementById("detailContent");

    if (!movieId) {
        content.innerHTML = `<p class="loading-text" style="padding:60px;text-align:center;">Thiếu ID phim.</p>`;
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/movie-detail.php?id=${encodeURIComponent(movieId)}`);
        const json = await res.json();

        if (!json.success) {
            content.innerHTML = `<p class="loading-text" style="padding:60px;text-align:center;">${json.message}</p>`;
            return;
        }

        currentMovie = json.data;
        renderDetail(currentMovie);
        loadRatingInfo(currentMovie.movie_id);
        loadComments(currentMovie.movie_id);
        checkFavoriteState(currentMovie.movie_id);
    } catch (err) {
        console.error("Lỗi tải chi tiết phim:", err);
        content.innerHTML = `<p class="loading-text" style="padding:60px;text-align:center;">Đã xảy ra lỗi khi tải dữ liệu.</p>`;
    }
}

// ---------- 2. RENDER GIAO DIỆN TỪ TEMPLATE ----------
function renderDetail(movie) {
    const template = document.getElementById("detailTemplate");
    const content = document.getElementById("detailContent");
    const clone = template.content.cloneNode(true);

    clone.getElementById("detailBannerBg").style.backgroundImage = `url('${movie.banner || movie.poster}')`;
    clone.getElementById("detailPoster").src = movie.poster || "assets/images/poster-placeholder.jpg";
    clone.getElementById("detailTitle").textContent = movie.title;
    clone.getElementById("detailOriginalTitle").textContent = movie.original_title || "";

    clone.getElementById("detailMeta").innerHTML = `
        <span>${movie.release_year}</span>
        <span>${movie.country || ""}</span>
        <span>${movie.duration ? movie.duration + " phút" : ""}</span>
        <span>${movie.type === "series" ? "Phim bộ" : "Phim lẻ"}</span>
        <span>👁 ${formatNumber(movie.views)} lượt xem</span>
    `;

    clone.getElementById("detailDesc").textContent = movie.description || "Chưa có mô tả.";
    clone.getElementById("detailDirector").textContent = movie.director_name || "Đang cập nhật";
    clone.getElementById("detailActors").textContent = movie.actors.map(a => a.actor_name).join(", ") || "Đang cập nhật";
    clone.getElementById("detailGenres").textContent = movie.genres.join(", ") || "Đang cập nhật";

    const watchBtn = clone.getElementById("watchBtn");
    watchBtn.href = `watch.html?id=${movie.movie_id}`;

    // Trailer
    const trailerFrame = clone.getElementById("trailerFrame");
    if (movie.trailer_url) {
        trailerFrame.src = movie.trailer_url;
    } else {
        clone.getElementById("trailerSection").style.display = "none";
    }

    // Phim liên quan
    const relatedGrid = clone.getElementById("relatedGrid");
    relatedGrid.innerHTML = movie.related.length > 0
        ? movie.related.map(renderMovieCard).join("")
        : `<p class="loading-text">Chưa có phim liên quan.</p>`;

    content.innerHTML = "";
    content.appendChild(clone);

    initStarRatingEvents(movie.movie_id);
    initFavoriteButton(movie.movie_id);
    initCommentForm(movie.movie_id);

    document.title = `${movie.title} - MovieHub`;
}

// ---------- 3. RATING (SAO) ----------
async function loadRatingInfo(movieId) {
    try {
        const res = await fetch(`${API_BASE}/rating.php?movie_id=${movieId}`);
        const json = await res.json();
        if (json.success) {
            currentUserRating = json.data.userStars || 0;
            updateStarDisplay(currentUserRating);
            document.getElementById("ratingText").textContent =
                `${json.data.average.toFixed(1)}/5 (${json.data.total} lượt đánh giá)`;
        }
    } catch (err) {
        console.error("Lỗi tải rating:", err);
    }
}

function updateStarDisplay(stars) {
    document.querySelectorAll("#starRating span").forEach(el => {
        el.classList.toggle("filled", parseInt(el.dataset.star) <= stars);
    });
}

function initStarRatingEvents(movieId) {
    const starEls = document.querySelectorAll("#starRating span");

    starEls.forEach(el => {
        el.addEventListener("mouseenter", () => updateStarDisplay(parseInt(el.dataset.star)));
        el.addEventListener("mouseleave", () => updateStarDisplay(currentUserRating));

        el.addEventListener("click", async () => {
            const stars = parseInt(el.dataset.star);
            try {
                const res = await fetch(`${API_BASE}/rating.php`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ movie_id: movieId, stars })
                });
                const json = await res.json();
                if (json.success) {
                    currentUserRating = stars;
                    showToast("Đã lưu đánh giá của bạn!");
                    loadRatingInfo(movieId);
                } else {
                    showToast(json.message, "error");
                    if (res.status === 401) window.location.href = "login.html";
                }
            } catch (err) {
                showToast("Lỗi khi gửi đánh giá", "error");
            }
        });
    });
}

// ---------- 4. FAVORITE BUTTON ----------
async function checkFavoriteState(movieId) {
    const btn = document.getElementById("favoriteBtn");
    try {
        const res = await fetch(`${API_BASE}/favorites.php?movie_id=${movieId}`);
        const json = await res.json();
        if (json.success) {
            btn.classList.toggle("active", json.isFavorite);
            btn.innerHTML = json.isFavorite ? "&#9829; Đã yêu thích" : "&#9825; Yêu thích";
        }
    } catch (err) {
        // Người dùng chưa đăng nhập -> giữ trạng thái mặc định, không báo lỗi
    }
}

function initFavoriteButton(movieId) {
    const btn = document.getElementById("favoriteBtn");
    btn.addEventListener("click", async () => {
        const isActive = btn.classList.contains("active");
        try {
            const res = await fetch(`${API_BASE}/favorites.php${isActive ? "?movie_id=" + movieId : ""}`, {
                method: isActive ? "DELETE" : "POST",
                headers: { "Content-Type": "application/json" },
                body: isActive ? null : JSON.stringify({ movie_id: movieId })
            });
            const json = await res.json();
            if (json.success) {
                btn.classList.toggle("active", !isActive);
                btn.innerHTML = !isActive ? "&#9829; Đã yêu thích" : "&#9825; Yêu thích";
                showToast(!isActive ? "Đã thêm vào yêu thích" : "Đã bỏ yêu thích");
            } else if (res.status === 401) {
                window.location.href = "login.html";
            }
        } catch (err) {
            showToast("Lỗi khi cập nhật yêu thích", "error");
        }
    });
}

// ---------- 5. BÌNH LUẬN ----------
async function loadComments(movieId) {
    const listEl = document.getElementById("commentList");
    try {
        const res = await fetch(`${API_BASE}/comments.php?movie_id=${movieId}`);
        const json = await res.json();

        document.getElementById("commentCount").textContent = json.data.length;

        if (json.data.length === 0) {
            listEl.innerHTML = `<p class="loading-text">Chưa có bình luận nào. Hãy là người đầu tiên!</p>`;
            return;
        }

        listEl.innerHTML = json.data.map(c => `
            <div class="comment-item" data-id="${c.comment_id}">
                <img src="${c.avatar || 'assets/images/avatar-default.png'}" alt="${c.username}">
                <div class="comment-item__body">
                    <div class="comment-item__header">
                        <strong>${c.username}</strong>
                        <span>${new Date(c.created_at).toLocaleDateString("vi-VN")}</span>
                    </div>
                    <p>${escapeHTML(c.content)}</p>
                    <button class="comment-delete-btn" data-comment-id="${c.comment_id}">Xóa</button>
                </div>
            </div>
        `).join("");

        listEl.querySelectorAll(".comment-delete-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                commentToDelete = btn.dataset.commentId;
                document.getElementById("deleteModal").classList.add("active");
            });
        });
    } catch (err) {
        listEl.innerHTML = `<p class="loading-text">Không thể tải bình luận.</p>`;
    }
}

function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

function initCommentForm(movieId) {
    const input = document.getElementById("commentInput");
    const btn = document.getElementById("submitCommentBtn");
    const errorEl = document.getElementById("commentError");

    btn.addEventListener("click", async () => {
        const content = input.value.trim();
        errorEl.textContent = "";

        if (content === "") {
            errorEl.textContent = "Vui lòng nhập nội dung bình luận.";
            return;
        }

        try {
            const res = await fetch(`${API_BASE}/comments.php`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ movie_id: movieId, content })
            });
            const json = await res.json();

            if (json.success) {
                input.value = "";
                loadComments(movieId);
                showToast("Đã đăng bình luận!");
            } else {
                errorEl.textContent = json.message;
                if (res.status === 401) {
                    setTimeout(() => window.location.href = "login.html", 1200);
                }
            }
        } catch (err) {
            errorEl.textContent = "Lỗi khi gửi bình luận.";
        }
    });

    // ---------- Modal xác nhận xóa ----------
    const modal = document.getElementById("deleteModal");
    document.getElementById("cancelDeleteBtn").addEventListener("click", () => {
        modal.classList.remove("active");
        commentToDelete = null;
    });

    document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
        if (!commentToDelete) return;
        try {
            const res = await fetch(`${API_BASE}/comments.php`, {
                method: "DELETE",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: `comment_id=${commentToDelete}`
            });
            const json = await res.json();
            if (json.success) {
                showToast("Đã xóa bình luận");
                loadComments(movieId);
            } else {
                showToast(json.message, "error");
            }
        } catch (err) {
            showToast("Lỗi khi xóa bình luận", "error");
        } finally {
            modal.classList.remove("active");
            commentToDelete = null;
        }
    });
}

// ---------- 6. KHỞI CHẠY ----------
document.addEventListener("DOMContentLoaded", loadMovieDetail);
