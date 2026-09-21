/* ============================================================
   ADMIN-COMMENTS.JS
   Chịu trách nhiệm riêng cho admin/comments.html:
   - Tải danh sách toàn bộ bình luận (tìm kiếm + phân trang)
   - Xóa bình luận vi phạm (có modal xác nhận)
   ============================================================ */

let adminCommentPage = 1;
let commentToDelete = null;

document.addEventListener("DOMContentLoaded", async () => {
    const hasAccess = await checkAdminAccess();
    if (!hasAccess) return;

    document.getElementById("pageContent").style.display = "block";
    loadComments();
    initSearch();
    initDeleteEvents();
});

function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

async function loadComments() {
    const tbody = document.getElementById("tableBody");
    tbody.innerHTML = `<tr><td colspan="5" class="loading-text">Đang tải...</td></tr>`;

    const keyword = document.getElementById("searchInputAdmin").value.trim();
    const query = new URLSearchParams({ page: adminCommentPage });
    if (keyword) query.set("keyword", keyword);

    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/comments.php?${query.toString()}`);
        const json = await res.json();

        if (!json.success || json.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="loading-text">Không có bình luận nào.</td></tr>`;
            document.getElementById("adminPagination").innerHTML = "";
            return;
        }

        tbody.innerHTML = json.data.map(c => `
            <tr>
                <td>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <img src="../${c.avatar || 'assets/images/avatar-default.png'}" alt="${c.username}" style="border-radius:50%;width:30px;height:30px;object-fit:cover;">
                        ${c.username}
                    </div>
                </td>
                <td><a href="../movie-detail.html?id=${c.movie_id}" target="_blank" style="color:var(--primary)">${c.movie_title}</a></td>
                <td style="max-width:280px;">${escapeHTML(c.content)}</td>
                <td>${new Date(c.created_at).toLocaleString("vi-VN")}</td>
                <td>
                    <div class="table-actions">
                        <button title="Xóa" onclick="askDelete(${c.comment_id})">🗑️</button>
                    </div>
                </td>
            </tr>
        `).join("");

        renderAdminPagination(json.page, json.totalPages);
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="5" class="loading-text">Lỗi tải dữ liệu.</td></tr>`;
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
            adminCommentPage = parseInt(btn.dataset.page);
            loadComments();
        });
    });
}

function initSearch() {
    let debounce = null;
    document.getElementById("searchInputAdmin").addEventListener("input", () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
            adminCommentPage = 1;
            loadComments();
        }, 350);
    });
}

function askDelete(id) {
    commentToDelete = id;
    document.getElementById("deleteModal").classList.add("active");
}

function initDeleteEvents() {
    document.getElementById("cancelDeleteBtn").addEventListener("click", () => {
        document.getElementById("deleteModal").classList.remove("active");
        commentToDelete = null;
    });

    document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
        if (!commentToDelete) return;
        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/comments.php?id=${commentToDelete}`, { method: "DELETE" });
            const json = await res.json();
            showToast(json.success ? "Đã xóa bình luận" : json.message, json.success ? "info" : "error");
            loadComments();
        } catch (err) {
            showToast("Lỗi khi xóa bình luận", "error");
        } finally {
            document.getElementById("deleteModal").classList.remove("active");
            commentToDelete = null;
        }
    });
}
