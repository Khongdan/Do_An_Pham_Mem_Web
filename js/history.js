/* ============================================================
   HISTORY.JS
   Chịu trách nhiệm riêng cho history.html:
   - Kiểm tra đăng nhập
   - Tải lịch sử xem (api/history.php)
   - Xóa từng mục hoặc xóa toàn bộ (có modal xác nhận)
   ============================================================ */

async function loadHistory() {
    const guard = document.getElementById("historyGuard");
    const list = document.getElementById("historyList");
    const clearBtn = document.getElementById("clearHistoryBtn");

    try {
        const res = await fetch(`${API_BASE}/history.php`);
        const json = await res.json();

        if (!json.success) {
            guard.style.display = "block";
            return;
        }

        list.style.display = "flex";

        if (json.data.length === 0) {
            list.innerHTML = `<div class="empty-state">Bạn chưa xem phim nào. <a href="movies.html" style="color:var(--primary)">Khám phá phim ngay &rarr;</a></div>`;
            return;
        }

        clearBtn.style.display = "inline-flex";

        list.innerHTML = json.data.map(item => `
            <div class="history-item">
                <img src="${item.poster || 'assets/images/poster-placeholder.jpg'}" alt="${item.title}"
                     onclick="window.location.href='movie-detail.html?id=${item.movie_id}'">
                <div class="history-item__info" onclick="window.location.href='movie-detail.html?id=${item.movie_id}'">
                    <h3>${item.title}</h3>
                    <span>${item.release_year} • ${item.type === "series" ? "Phim bộ" : "Phim lẻ"} • ★ ${parseFloat(item.rating).toFixed(1)}</span>
                    <br>
                    <span>Xem gần nhất: ${new Date(item.last_watched).toLocaleString("vi-VN")}</span>
                </div>
                <div class="history-item__actions">
                    <a href="watch.html?id=${item.movie_id}" class="btn btn--outline btn--sm">Xem lại</a>
                    <button class="history-delete-btn" title="Xóa khỏi lịch sử" onclick="removeHistoryItem(${item.movie_id})">&times;</button>
                </div>
            </div>
        `).join("");
    } catch (err) {
        console.error("Lỗi tải lịch sử xem:", err);
        guard.style.display = "block";
    }
}

async function removeHistoryItem(movieId) {
    try {
        const res = await fetch(`${API_BASE}/history.php?movie_id=${movieId}`, { method: "DELETE" });
        const json = await res.json();
        if (json.success) {
            showToast("Đã xóa khỏi lịch sử");
            loadHistory();
        } else {
            showToast(json.message, "error");
        }
    } catch (err) {
        showToast("Lỗi khi xóa", "error");
    }
}

function initClearHistoryModal() {
    const modal = document.getElementById("clearHistoryModal");

    document.getElementById("clearHistoryBtn").addEventListener("click", () => {
        modal.classList.add("active");
    });

    document.getElementById("cancelClearHistoryBtn").addEventListener("click", () => {
        modal.classList.remove("active");
    });

    document.getElementById("confirmClearHistoryBtn").addEventListener("click", async () => {
        try {
            const res = await fetch(`${API_BASE}/history.php`, { method: "DELETE" });
            const json = await res.json();
            if (json.success) {
                showToast("Đã xóa toàn bộ lịch sử");
                loadHistory();
            } else {
                showToast(json.message, "error");
            }
        } catch (err) {
            showToast("Lỗi khi xóa lịch sử", "error");
        } finally {
            modal.classList.remove("active");
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    loadHistory();
    initClearHistoryModal();
});
