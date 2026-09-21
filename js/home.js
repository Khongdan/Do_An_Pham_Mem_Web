/* ============================================================
   HOME.JS
   Chịu trách nhiệm riêng cho trang chủ (index.html):
   - Lấy phim nổi bật để render Hero Banner (slider tự chạy)
   - Lấy và render 4 khối phim: Nổi bật, Mới, Phổ biến, Đánh giá cao
   Toàn bộ dữ liệu lấy từ api/movies.php (KHÔNG truy cập DB trực tiếp)
   ============================================================ */

let heroMovies = [];
let heroIndex = 0;
let heroTimer = null;

// ---------- 1. TẢI DỮ LIỆU HERO BANNER ----------
async function loadHeroBanner() {
    const slidesWrap = document.getElementById("heroSlides");
    const dotsWrap = document.getElementById("heroDots");
    if (!slidesWrap) return;

    try {
        const res = await fetch(`${API_BASE}/movies.php?type=featured`, { cache: "no-store" });
        const json = await res.json();

        if (!json.success || json.data.length === 0) {
            slidesWrap.innerHTML = `<div class="hero__loading">Chưa có phim nổi bật.</div>`;
            return;
        }

        heroMovies = json.data;

        slidesWrap.innerHTML = heroMovies.map((movie, i) => `
            <div class="hero__slide ${i === 0 ? "active" : ""}" style="background-image:url('${movie.banner || movie.poster}')">
                <div class="hero__content">
                    <span class="hero__badge">PHIM NỔI BẬT</span>
                    <h1 class="hero__title">${movie.title}</h1>
                    <div class="hero__meta">
                        <span class="hero__rating">★ ${parseFloat(movie.rating).toFixed(1)}</span>
                        <span>${movie.release_year}</span>
                        <span>${movie.duration ? movie.duration + " phút" : ""}</span>
                        <span>${movie.genres || ""}</span>
                    </div>
                    <p class="hero__desc">${movie.description || ""}</p>
                    <div class="hero__actions">
                        <a href="watch.html?id=${movie.movie_id}" class="btn btn--primary">&#9658; Xem ngay</a>
                        <a href="movie-detail.html?id=${movie.movie_id}" class="btn btn--outline">Chi tiết</a>
                    </div>
                </div>
            </div>
        `).join("");

        dotsWrap.innerHTML = heroMovies.map((_, i) =>
            `<span class="hero__dot ${i === 0 ? "active" : ""}" data-index="${i}"></span>`
        ).join("");

        dotsWrap.querySelectorAll(".hero__dot").forEach(dot => {
            dot.addEventListener("click", () => {
                goToHeroSlide(parseInt(dot.dataset.index));
                resetHeroTimer();
            });
        });

        startHeroAutoplay();
    } catch (err) {
        console.error("Lỗi tải hero banner:", err);
        slidesWrap.innerHTML = `<div class="hero__loading">Không thể tải dữ liệu phim.</div>`;
    }
}

// ---------- 2. ĐIỀU KHIỂN SLIDER ----------
function goToHeroSlide(index) {
    const slides = document.querySelectorAll(".hero__slide");
    const dots = document.querySelectorAll(".hero__dot");
    if (slides.length === 0) return;

    heroIndex = (index + slides.length) % slides.length;

    slides.forEach((s, i) => s.classList.toggle("active", i === heroIndex));
    dots.forEach((d, i) => d.classList.toggle("active", i === heroIndex));
}

function startHeroAutoplay() {
    heroTimer = setInterval(() => goToHeroSlide(heroIndex + 1), 6000);
}

function resetHeroTimer() {
    clearInterval(heroTimer);
    startHeroAutoplay();
}

function initHeroControls() {
    const prevBtn = document.getElementById("heroPrev");
    const nextBtn = document.getElementById("heroNext");

    prevBtn?.addEventListener("click", () => {
        goToHeroSlide(heroIndex - 1);
        resetHeroTimer();
    });

    nextBtn?.addEventListener("click", () => {
        goToHeroSlide(heroIndex + 1);
        resetHeroTimer();
    });
}

// ---------- 3. TẢI CÁC KHỐI PHIM (Nổi bật / Mới / Phổ biến / Đánh giá cao) ----------
async function loadMovieSection(type, gridId, limit = 6) {
    const grid = document.getElementById(gridId);
    if (!grid) return;

    try {
        const res = await fetch(`${API_BASE}/movies.php?type=${type}&limit=${limit}`, { cache: "no-store" });
        const json = await res.json();

        if (json.success && json.data.length > 0) {
            grid.innerHTML = json.data.map(renderMovieCard).join("");
        } else {
            grid.innerHTML = `<p class="loading-text">Chưa có phim.</p>`;
        }
    } catch (err) {
        console.error(`Lỗi tải khối phim (${type}):`, err);
        grid.innerHTML = `<p class="loading-text">Không thể tải dữ liệu.</p>`;
    }
}

// ---------- 4. KHỞI CHẠY TRANG CHỦ ----------
document.addEventListener("DOMContentLoaded", () => {
    loadHeroBanner();
    initHeroControls();

    // Dùng type "featured" cho khối "Phim Nổi Bật" nhưng lấy thêm số lượng khác hero
    loadMovieSection("popular", "featuredGrid", 6);   // Phim nổi bật = phổ biến nhất (demo)
    loadMovieSection("newest", "newestGrid", 6);
    loadMovieSection("popular", "popularGrid", 6);
    loadMovieSection("top-rated", "topRatedGrid", 6);
});
