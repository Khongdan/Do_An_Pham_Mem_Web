/* ============================================================
   WATCH.JS
   Chịu trách nhiệm riêng cho watch.html:
   - Lấy id (và episode nếu có) từ URL
   - Gọi api/watch.php để lấy video_url + danh sách tập
   - Xử lý episode selector (chuyển tập, tập trước/tập tiếp theo)
   - Video controls cơ bản do thẻ <video> đảm nhiệm; JS chỉ điều
     hướng nguồn phát và đồng bộ giao diện chọn tập.
   - Tải phim liên quan (dùng lại API movie-detail.php)
   ============================================================ */

let currentEpisodes = [];
let currentEpisodeIndex = 0;
let currentMovieId = null;

async function loadWatchData() {
    currentMovieId = getQueryParam("id");
    const episodeParam = getQueryParam("episode");

    if (!currentMovieId) {
        document.getElementById("watchTitle").textContent = "Thiếu ID phim.";
        return;
    }

    try {
        const query = new URLSearchParams({ id: currentMovieId });
        if (episodeParam) query.set("episode", episodeParam);

        const res = await fetch(`${API_BASE}/watch.php?${query.toString()}`);
        const json = await res.json();

        if (!json.success) {
            document.getElementById("watchTitle").textContent = json.message;
            return;
        }

        const data = json.data;
        document.getElementById("watchTitle").textContent = data.title;
        document.getElementById("watchDesc").textContent = data.description || "";
        document.getElementById("backToDetailBtn").href = `movie-detail.html?id=${data.movie_id}`;

        const player = document.getElementById("videoPlayer");
        player.src = data.video_url;

        if (data.type === "series" && data.episodes.length > 0) {
            currentEpisodes = data.episodes;
            const activeNum = episodeParam ? parseInt(episodeParam) : data.episodes[0].episode_number;
            currentEpisodeIndex = currentEpisodes.findIndex(e => e.episode_number === activeNum);
            if (currentEpisodeIndex < 0) currentEpisodeIndex = 0;

            renderEpisodeList();
            updateEpisodeNav();
            document.getElementById("episodeListSection").style.display = "block";
            document.getElementById("episodeNav").style.display = "flex";
        }

        loadRelatedMovies(data.movie_id);
    } catch (err) {
        console.error("Lỗi tải dữ liệu phim:", err);
        document.getElementById("watchTitle").textContent = "Đã xảy ra lỗi khi tải dữ liệu.";
    }
}

function renderEpisodeList() {
    const grid = document.getElementById("episodeGrid");
    grid.innerHTML = currentEpisodes.map((ep, i) => `
        <div class="episode-item ${i === currentEpisodeIndex ? "active" : ""}" data-index="${i}">
            Tập ${ep.episode_number}
        </div>
    `).join("");

    grid.querySelectorAll(".episode-item").forEach(item => {
        item.addEventListener("click", () => {
            playEpisode(parseInt(item.dataset.index));
        });
    });
}

function playEpisode(index) {
    if (index < 0 || index >= currentEpisodes.length) return;
    currentEpisodeIndex = index;
    const ep = currentEpisodes[index];

    const player = document.getElementById("videoPlayer");
    player.src = ep.video_url;
    player.play().catch(() => {}); // Một số trình duyệt chặn autoplay, bỏ qua lỗi

    // Cập nhật URL để có thể chia sẻ / F5 giữ đúng tập
    const newUrl = `watch.html?id=${currentMovieId}&episode=${ep.episode_number}`;
    window.history.replaceState({}, "", newUrl);

    renderEpisodeList();
    updateEpisodeNav();
}

function updateEpisodeNav() {
    const ep = currentEpisodes[currentEpisodeIndex];
    document.getElementById("currentEpisodeLabel").textContent =
        `Tập ${ep.episode_number}${ep.episode_title ? ": " + ep.episode_title : ""} / ${currentEpisodes.length} tập`;

    document.getElementById("prevEpisodeBtn").disabled = currentEpisodeIndex === 0;
    document.getElementById("nextEpisodeBtn").disabled = currentEpisodeIndex === currentEpisodes.length - 1;
}

function initEpisodeButtons() {
    document.getElementById("prevEpisodeBtn").addEventListener("click", () => playEpisode(currentEpisodeIndex - 1));
    document.getElementById("nextEpisodeBtn").addEventListener("click", () => playEpisode(currentEpisodeIndex + 1));
}

async function loadRelatedMovies(movieId) {
    const grid = document.getElementById("watchRelatedGrid");
    try {
        const res = await fetch(`${API_BASE}/movie-detail.php?id=${movieId}`);
        const json = await res.json();
        if (json.success && json.data.related.length > 0) {
            grid.innerHTML = json.data.related.map(renderMovieCard).join("");
        } else {
            grid.innerHTML = `<p class="loading-text">Chưa có phim liên quan.</p>`;
        }
    } catch (err) {
        grid.innerHTML = `<p class="loading-text">Không thể tải dữ liệu.</p>`;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadWatchData();
    initEpisodeButtons();
});
