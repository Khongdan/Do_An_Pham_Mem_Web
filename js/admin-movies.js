/* ============================================================
   ADMIN-MOVIES.JS
   Chịu trách nhiệm riêng cho admin/movies.html:
   - Tải danh sách phim dạng bảng (search + pagination)
   - Mở modal thêm/sửa phim, đổ dữ liệu Genres/Directors/Actors vào form
   - Submit form -> POST (thêm) hoặc PUT (sửa) tới api/admin/movies.php
   - Xóa phim (có modal xác nhận)
   ============================================================ */

let adminMoviePage = 1;
let lookups = { genres: [], directors: [], actors: [] };
let movieToDelete = null;

// ---------- 1. KHỞI CHẠY ----------
document.addEventListener("DOMContentLoaded", async () => {
    const hasAccess = await checkAdminAccess();
    if (!hasAccess) return;

    document.getElementById("moviesAdminContent").style.display = "block";

    await loadLookups();
    loadMoviesTable();

    initSearchEvent();
    initAddButton();
    initModalEvents();
    initFormSubmit();
    initDeleteModal();
    initFileUploads();
    initMovieTypeToggle();
});

// ---------- 1b. ẨN/HIỆN Ô VIDEO PHIM LẺ THEO LOẠI PHIM ----------
function syncVideoFieldVisibility() {
    const typeSelect = document.getElementById("movieType");
    const videoGroup = document.getElementById("movieVideoGroup");
    videoGroup.style.display = typeSelect.value === "movie" ? "block" : "none";
}

function initMovieTypeToggle() {
    document.getElementById("movieType").addEventListener("change", syncVideoFieldVisibility);
    syncVideoFieldVisibility();
}

// ---------- 1c. UPLOAD FILE THẬT (poster, banner, video) ----------
// Khi admin chọn file, upload NGAY qua api/admin/upload.php (dùng hàm dùng chung
// bindAdminUpload() trong admin.js), nhận về đường dẫn và tự động điền vào ô text
// tương ứng - admin vẫn có thể sửa tay nếu muốn.
function initFileUploads() {
    bindAdminUpload("moviePosterFile", "poster", "moviePoster", "moviePosterStatus");
    bindAdminUpload("movieBannerFile", "banner", "movieBanner", "movieBannerStatus");
    bindAdminUpload("movieVideoFile", "video_movie", "movieVideoUrl", "movieVideoStatus");
}

// ---------- 2. TẢI DANH SÁCH GENRES/DIRECTORS/ACTORS (dùng cho form) ----------
async function loadLookups() {
    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/lookups.php`);
        const json = await res.json();
        if (json.success) lookups = json.data;

        document.getElementById("movieDirector").innerHTML =
            `<option value="">-- Chọn đạo diễn --</option>` +
            lookups.directors.map(d => `<option value="${d.director_id}">${d.director_name}</option>`).join("");

        document.getElementById("genreCheckboxList").innerHTML = lookups.genres.map(g => `
            <label class="checkbox-chip">
                <input type="checkbox" name="genre_ids" value="${g.genre_id}"> ${g.genre_name}
            </label>
        `).join("");

        document.getElementById("actorCheckboxList").innerHTML = lookups.actors.map(a => `
            <label class="checkbox-chip">
                <input type="checkbox" name="actor_ids" value="${a.actor_id}"> ${a.actor_name}
            </label>
        `).join("");
    } catch (err) {
        console.error("Lỗi tải danh mục:", err);
    }
}

// ---------- 3. TẢI BẢNG DANH SÁCH PHIM ----------
async function loadMoviesTable() {
    const tbody = document.getElementById("moviesTableBody");
    tbody.innerHTML = `<tr><td colspan="8" class="loading-text">Đang tải...</td></tr>`;

    const keyword = document.getElementById("movieSearchInput").value.trim();
    const query = new URLSearchParams({ page: adminMoviePage });
    if (keyword) query.set("keyword", keyword);

    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/movies.php?${query.toString()}`);
        const json = await res.json();

        if (!json.success || json.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="loading-text">Không có phim nào.</td></tr>`;
            document.getElementById("adminPagination").innerHTML = "";
            return;
        }

        tbody.innerHTML = json.data.map(m => `
            <tr>
                <td><img src="../${m.poster || 'assets/images/poster-placeholder.jpg'}" alt="${m.title}"></td>
                <td>${m.title}</td>
                <td>${m.release_year}</td>
                <td>${m.type === "series" ? "Phim bộ" : "Phim lẻ"}</td>
                <td>${m.director_name || "—"}</td>
                <td>${formatNumber(m.views)}</td>
                <td><span class="status-badge status-badge--${m.status}">${m.status === "active" ? "Hiển thị" : "Ẩn"}</span></td>
                <td>
                    <div class="table-actions">
                        <button title="Sửa" onclick="openEditMovie(${m.movie_id})">✏️</button>
                        <button title="Xóa" onclick="askDeleteMovie(${m.movie_id})">🗑️</button>
                    </div>
                </td>
            </tr>
        `).join("");

        renderAdminPagination(json.page, json.totalPages);
    } catch (err) {
        console.error("Lỗi tải danh sách phim:", err);
        tbody.innerHTML = `<tr><td colspan="8" class="loading-text">Đã xảy ra lỗi khi tải dữ liệu.</td></tr>`;
    }
}

function renderAdminPagination(page, totalPages) {
    const wrap = document.getElementById("adminPagination");
    if (totalPages <= 1) { wrap.innerHTML = ""; return; }

    let html = `<button ${page === 1 ? "disabled" : ""} data-page="${page - 1}">&#10094;</button>`;
    for (let i = 1; i <= totalPages; i++) {
        html += `<button class="${i === page ? "active" : ""}" data-page="${i}">${i}</button>`;
    }
    html += `<button ${page === totalPages ? "disabled" : ""} data-page="${page + 1}">&#10095;</button>`;
    wrap.innerHTML = html;

    wrap.querySelectorAll("button[data-page]").forEach(btn => {
        btn.addEventListener("click", () => {
            adminMoviePage = parseInt(btn.dataset.page);
            loadMoviesTable();
        });
    });
}

function initSearchEvent() {
    let debounce = null;
    document.getElementById("movieSearchInput").addEventListener("input", () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
            adminMoviePage = 1;
            loadMoviesTable();
        }, 350);
    });
}

// ---------- 4. MỞ MODAL THÊM / SỬA ----------
function initAddButton() {
    document.getElementById("addMovieBtn").addEventListener("click", () => openMovieModal());
}

function openMovieModal() {
    document.getElementById("movieModalTitle").textContent = "Thêm phim mới";
    document.getElementById("movieForm").reset();
    document.getElementById("movieId").value = "";
    document.getElementById("movieVideoUrl").value = "";
    document.getElementById("movieFormError").textContent = "";
    ["moviePosterStatus", "movieBannerStatus", "movieVideoStatus"].forEach(id => {
        document.getElementById(id).textContent = "";
        document.getElementById(id).className = "upload-status";
    });
    document.querySelectorAll('input[name="genre_ids"], input[name="actor_ids"]').forEach(cb => cb.checked = false);
    document.getElementById("movieModal").classList.add("active");
    syncVideoFieldVisibility();
}

async function openEditMovie(movieId) {
    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/movies.php?id=${movieId}`);
        const json = await res.json();
        if (!json.success) { showToast(json.message, "error"); return; }

        const m = json.data;
        document.getElementById("movieModalTitle").textContent = "Sửa thông tin phim";
        document.getElementById("movieFormError").textContent = "";
        document.getElementById("movieId").value = m.movie_id;
        document.getElementById("movieTitle").value = m.title;
        document.getElementById("movieOriginalTitle").value = m.original_title || "";
        document.getElementById("movieDescription").value = m.description || "";
        document.getElementById("movieYear").value = m.release_year;
        document.getElementById("movieDuration").value = m.duration || "";
        document.getElementById("movieCountry").value = m.country || "";
        document.getElementById("movieDirector").value = m.director_id || "";
        document.getElementById("moviePoster").value = m.poster || "";
        document.getElementById("movieBanner").value = m.banner || "";
        document.getElementById("movieTrailer").value = m.trailer_url || "";
        document.getElementById("movieVideoUrl").value = m.video_url || "";
        document.getElementById("movieType").value = m.type;
        document.getElementById("movieStatus").value = m.status;

        ["moviePosterStatus", "movieBannerStatus", "movieVideoStatus"].forEach(id => {
            document.getElementById(id).textContent = "";
            document.getElementById(id).className = "upload-status";
        });

        document.querySelectorAll('input[name="genre_ids"]').forEach(cb => {
            cb.checked = m.genre_ids.includes(parseInt(cb.value));
        });
        document.querySelectorAll('input[name="actor_ids"]').forEach(cb => {
            cb.checked = m.actor_ids.includes(parseInt(cb.value));
        });

        document.getElementById("movieModal").classList.add("active");
        syncVideoFieldVisibility();
    } catch (err) {
        showToast("Lỗi khi tải thông tin phim", "error");
    }
}

function initModalEvents() {
    document.getElementById("cancelMovieModalBtn").addEventListener("click", () => {
        document.getElementById("movieModal").classList.remove("active");
    });
}

// ---------- 5. SUBMIT FORM (THÊM / SỬA) ----------
function initFormSubmit() {
    document.getElementById("movieForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const errorEl = document.getElementById("movieFormError");
        errorEl.textContent = "";

        const movieId = document.getElementById("movieId").value;

        const genreIds = Array.from(document.querySelectorAll('input[name="genre_ids"]:checked')).map(cb => parseInt(cb.value));
        const actorIds = Array.from(document.querySelectorAll('input[name="actor_ids"]:checked')).map(cb => parseInt(cb.value));

        const payload = {
            movie_id: movieId ? parseInt(movieId) : undefined,
            title: document.getElementById("movieTitle").value.trim(),
            original_title: document.getElementById("movieOriginalTitle").value.trim(),
            description: document.getElementById("movieDescription").value.trim(),
            release_year: document.getElementById("movieYear").value,
            duration: document.getElementById("movieDuration").value,
            country: document.getElementById("movieCountry").value.trim(),
            director_id: document.getElementById("movieDirector").value,
            poster: document.getElementById("moviePoster").value.trim(),
            banner: document.getElementById("movieBanner").value.trim(),
            trailer_url: document.getElementById("movieTrailer").value.trim(),
            video_url: document.getElementById("movieVideoUrl").value.trim(),
            type: document.getElementById("movieType").value,
            status: document.getElementById("movieStatus").value,
            genre_ids: genreIds,
            actor_ids: actorIds
        };

        if (payload.title === "") {
            errorEl.textContent = "Vui lòng nhập tên phim.";
            return;
        }

        const saveBtn = document.getElementById("saveMovieBtn");
        saveBtn.disabled = true;
        saveBtn.textContent = "Đang lưu...";

        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/movies.php`, {
                method: movieId ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const json = await res.json();

            if (json.success) {
                showToast(movieId ? "Đã cập nhật phim" : "Đã thêm phim mới");
                document.getElementById("movieModal").classList.remove("active");
                loadMoviesTable();
            } else {
                errorEl.textContent = json.message;
            }
        } catch (err) {
            errorEl.textContent = "Lỗi kết nối máy chủ.";
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = "Lưu phim";
        }
    });
}

// ---------- 6. XÓA PHIM ----------
function askDeleteMovie(movieId) {
    movieToDelete = movieId;
    document.getElementById("deleteMovieModal").classList.add("active");
}

function initDeleteModal() {
    document.getElementById("cancelDeleteMovieBtn").addEventListener("click", () => {
        document.getElementById("deleteMovieModal").classList.remove("active");
        movieToDelete = null;
    });

    document.getElementById("confirmDeleteMovieBtn").addEventListener("click", async () => {
        if (!movieToDelete) return;
        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/movies.php?id=${movieToDelete}`, { method: "DELETE" });
            const json = await res.json();
            if (json.success) {
                showToast("Đã xóa phim");
                loadMoviesTable();
            } else {
                showToast(json.message, "error");
            }
        } catch (err) {
            showToast("Lỗi khi xóa phim", "error");
        } finally {
            document.getElementById("deleteMovieModal").classList.remove("active");
            movieToDelete = null;
        }
    });
}
