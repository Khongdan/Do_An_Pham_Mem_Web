/* ============================================================
   MOVIES.JS
   Chịu trách nhiệm riêng cho trang movies.html:
   - Đọc query string (genre, year, search...) khi vào trang từ link khác
   - Xử lý filter, sort, TỪ KHÓA TÌM KIẾM (JS xử lý giao diện, PHP xử lý truy vấn)
   - Gọi api/movies.php để lấy dữ liệu theo trang (pagination)
   - Từ khóa tìm kiếm được gộp chung vào api/movies.php (type=list&search=...)
     nên có thể kết hợp cùng lúc với filter/sort/pagination, thay vì tách riêng
     một API khác như trước.
   ============================================================ */

let currentPage = 1;
const PAGE_LIMIT = 12;
let searchDebounceTimer = null;

// ---------- 1. LẤY GIÁ TRỊ FILTER + TỪ KHÓA HIỆN TẠI ----------
function getCurrentFilters() {
    return {
        search: document.getElementById("searchKeywordInput").value.trim(),
        genre: document.getElementById("filterGenre").value,
        year: document.getElementById("filterYear").value,
        country: document.getElementById("filterCountry").value,
        sort: document.getElementById("sortSelect").value
    };
}

// ---------- 2. TẢI DANH SÁCH PHIM THEO FILTER/SORT/TỪ KHÓA/PAGE ----------
async function loadMoviesList() {
    const grid = document.getElementById("moviesGrid");
    const countEl = document.getElementById("resultCount");
    grid.innerHTML = `<p class="loading-text">Đang tải phim...</p>`;

    const { search, genre, year, country, sort } = getCurrentFilters();

    const query = new URLSearchParams({
        type: "list",
        search, genre, year, country, sort,
        page: currentPage,
        limit: PAGE_LIMIT
    });

    // Đồng bộ từ khóa/bộ lọc hiện tại lên thanh địa chỉ - để F5 hoặc chia sẻ link vẫn giữ đúng kết quả
    const newUrl = `movies.html?${query.toString()}`;
    window.history.replaceState({}, "", newUrl);

    try {
        const res = await fetch(`${API_BASE}/movies.php?${query.toString()}`, { cache: "no-store" });
        const json = await res.json();

        updatePageTitle(search, genre);

        if (json.success && json.data.length > 0) {
            grid.innerHTML = json.data.map(renderMovieCard).join("");
            countEl.textContent = search
                ? `Tìm thấy ${json.total} kết quả cho "${search}"`
                : `Tìm thấy ${json.total} phim`;
            renderPagination(json.page, json.totalPages);
        } else {
            grid.innerHTML = search
                ? `<p class="loading-text">Không tìm thấy phim nào khớp với "${search}".</p>`
                : `<p class="loading-text">Không tìm thấy phim phù hợp với bộ lọc.</p>`;
            countEl.textContent = "";
            document.getElementById("pagination").innerHTML = "";
        }
    } catch (err) {
        console.error("Lỗi tải danh sách phim:", err);
        grid.innerHTML = `<p class="loading-text">Đã xảy ra lỗi khi tải dữ liệu.</p>`;
    }
}

function updatePageTitle(search, genre) {
    const titleEl = document.getElementById("pageTitle");
    if (search) {
        titleEl.textContent = `Kết quả tìm kiếm: "${search}"`;
    } else if (genre) {
        titleEl.textContent = `Thể loại: ${genre}`;
    } else {
        titleEl.textContent = "Tất cả phim";
    }
}

// ---------- 3. RENDER PHÂN TRANG ----------
function renderPagination(page, totalPages) {
    const wrap = document.getElementById("pagination");
    if (totalPages <= 1) {
        wrap.innerHTML = "";
        return;
    }

    let html = `<button ${page === 1 ? "disabled" : ""} data-page="${page - 1}">&#10094;</button>`;

    for (let i = 1; i <= totalPages; i++) {
        // Chỉ hiện tối đa 5 số trang xung quanh trang hiện tại
        if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
            html += `<button class="${i === page ? "active" : ""}" data-page="${i}">${i}</button>`;
        } else if (i === page - 2 || i === page + 2) {
            html += `<span>...</span>`;
        }
    }

    html += `<button ${page === totalPages ? "disabled" : ""} data-page="${page + 1}">&#10095;</button>`;
    wrap.innerHTML = html;

    wrap.querySelectorAll("button[data-page]").forEach(btn => {
        btn.addEventListener("click", () => {
            currentPage = parseInt(btn.dataset.page);
            loadMoviesList();
            window.scrollTo({ top: 300, behavior: "smooth" });
        });
    });
}

// ---------- 4. GẮN SỰ KIỆN CHO Ô TỪ KHÓA + FILTER/SORT ----------
function initFilterEvents() {
    // Ô từ khóa: chờ người dùng ngừng gõ 400ms rồi mới gọi API (debounce),
    // tránh gửi request liên tục theo từng phím bấm.
    document.getElementById("searchKeywordInput").addEventListener("input", () => {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            currentPage = 1;
            loadMoviesList();
        }, 400);
    });

    // Enter để tìm ngay, không cần chờ debounce
    document.getElementById("searchKeywordInput").addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            clearTimeout(searchDebounceTimer);
            currentPage = 1;
            loadMoviesList();
        }
    });

    ["filterGenre", "filterYear", "filterCountry", "sortSelect"].forEach(id => {
        document.getElementById(id).addEventListener("change", () => {
            currentPage = 1;
            loadMoviesList();
        });
    });

    document.getElementById("resetFilterBtn").addEventListener("click", () => {
        document.getElementById("searchKeywordInput").value = "";
        document.getElementById("filterGenre").value = "";
        document.getElementById("filterYear").value = "";
        document.getElementById("filterCountry").value = "";
        document.getElementById("sortSelect").value = "newest";
        currentPage = 1;
        loadMoviesList();
    });
}

// ---------- 5. ÁP DỤNG FILTER/TỪ KHÓA TỪ QUERY STRING (khi đến từ link chia sẻ hoặc navbar search) ----------
function applyFiltersFromURL() {
    const search = getQueryParam("search");
    const genre = getQueryParam("genre");
    const year = getQueryParam("year");
    const country = getQueryParam("country");
    const sort = getQueryParam("sort");
    const page = getQueryParam("page");

    if (search) document.getElementById("searchKeywordInput").value = search;
    if (genre) document.getElementById("filterGenre").value = genre;
    if (year) document.getElementById("filterYear").value = year;
    if (country) document.getElementById("filterCountry").value = country;
    if (sort) document.getElementById("sortSelect").value = sort;
    if (page) currentPage = parseInt(page) || 1;
}

// ---------- 6. KHỞI CHẠY ----------
document.addEventListener("DOMContentLoaded", () => {
    applyFiltersFromURL();
    initFilterEvents();
    loadMoviesList();
});
