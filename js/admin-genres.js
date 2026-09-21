/* ============================================================
   ADMIN-GENRES.JS
   Chịu trách nhiệm riêng cho admin/genres.html:
   - Tải danh sách thể loại (kèm số phim thuộc mỗi thể loại)
   - Thêm / sửa / xóa thể loại qua api/admin/genres.php
   ============================================================ */

let allGenres = [];
let genreToDelete = null;

document.addEventListener("DOMContentLoaded", async () => {
    const hasAccess = await checkAdminAccess();
    if (!hasAccess) return;

    document.getElementById("pageContent").style.display = "block";
    loadGenres();
    initSearch();
    initAddButton();
    initFormEvents();
    initDeleteEvents();
});

async function loadGenres() {
    const tbody = document.getElementById("tableBody");
    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/genres.php`);
        const json = await res.json();
        allGenres = json.data;
        renderTable(allGenres);
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="3" class="loading-text">Lỗi tải dữ liệu.</td></tr>`;
    }
}

function renderTable(list) {
    const tbody = document.getElementById("tableBody");
    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3" class="loading-text">Không có thể loại nào.</td></tr>`;
        return;
    }
    tbody.innerHTML = list.map(g => `
        <tr>
            <td>${g.genre_name}</td>
            <td>${g.movie_count}</td>
            <td>
                <div class="table-actions">
                    <button title="Sửa" onclick="openEdit(${g.genre_id}, '${g.genre_name.replace(/'/g, "\\'")}')">✏️</button>
                    <button title="Xóa" onclick="askDelete(${g.genre_id})">🗑️</button>
                </div>
            </td>
        </tr>
    `).join("");
}

function initSearch() {
    document.getElementById("searchInputAdmin").addEventListener("input", (e) => {
        const kw = e.target.value.trim().toLowerCase();
        renderTable(allGenres.filter(g => g.genre_name.toLowerCase().includes(kw)));
    });
}

function initAddButton() {
    document.getElementById("addBtn").addEventListener("click", () => {
        document.getElementById("formModalTitle").textContent = "Thêm thể loại";
        document.getElementById("itemId").value = "";
        document.getElementById("itemName").value = "";
        document.getElementById("formError").textContent = "";
        document.getElementById("formModal").classList.add("active");
    });
}

function openEdit(id, name) {
    document.getElementById("formModalTitle").textContent = "Sửa thể loại";
    document.getElementById("itemId").value = id;
    document.getElementById("itemName").value = name;
    document.getElementById("formError").textContent = "";
    document.getElementById("formModal").classList.add("active");
}

function initFormEvents() {
    document.getElementById("cancelFormBtn").addEventListener("click", () => {
        document.getElementById("formModal").classList.remove("active");
    });

    document.getElementById("itemForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = document.getElementById("itemId").value;
        const name = document.getElementById("itemName").value.trim();
        const errorEl = document.getElementById("formError");

        if (name === "") { errorEl.textContent = "Vui lòng nhập tên thể loại."; return; }

        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/genres.php`, {
                method: id ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(id ? { genre_id: parseInt(id), genre_name: name } : { genre_name: name })
            });
            const json = await res.json();
            if (json.success) {
                showToast(id ? "Đã cập nhật thể loại" : "Đã thêm thể loại");
                document.getElementById("formModal").classList.remove("active");
                loadGenres();
            } else {
                errorEl.textContent = json.message;
            }
        } catch (err) {
            errorEl.textContent = "Lỗi kết nối máy chủ.";
        }
    });
}

function askDelete(id) {
    genreToDelete = id;
    document.getElementById("deleteModal").classList.add("active");
}

function initDeleteEvents() {
    document.getElementById("cancelDeleteBtn").addEventListener("click", () => {
        document.getElementById("deleteModal").classList.remove("active");
        genreToDelete = null;
    });

    document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
        if (!genreToDelete) return;
        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/genres.php?id=${genreToDelete}`, { method: "DELETE" });
            const json = await res.json();
            showToast(json.success ? "Đã xóa thể loại" : json.message, json.success ? "info" : "error");
            loadGenres();
        } catch (err) {
            showToast("Lỗi khi xóa", "error");
        } finally {
            document.getElementById("deleteModal").classList.remove("active");
            genreToDelete = null;
        }
    });
}
