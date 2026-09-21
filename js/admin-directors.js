/* ============================================================
   ADMIN-DIRECTORS.JS
   Chịu trách nhiệm riêng cho admin/directors.html:
   - Tải danh sách đạo diễn (kèm số phim đã đạo diễn)
   - Thêm / sửa / xóa đạo diễn qua api/admin/directors.php
   ============================================================ */

let allDirectors = [];
let directorToDelete = null;

document.addEventListener("DOMContentLoaded", async () => {
    const hasAccess = await checkAdminAccess();
    if (!hasAccess) return;

    document.getElementById("pageContent").style.display = "block";
    loadDirectors();
    initSearch();
    initAddButton();
    initFormEvents();
    initDeleteEvents();
    bindAdminUpload("itemPhotoFile", "person", "itemPhoto", "itemPhotoStatus");
});

async function loadDirectors() {
    const tbody = document.getElementById("tableBody");
    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/directors.php`);
        const json = await res.json();
        allDirectors = json.data;
        renderTable(allDirectors);
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="4" class="loading-text">Lỗi tải dữ liệu.</td></tr>`;
    }
}

function renderTable(list) {
    const tbody = document.getElementById("tableBody");
    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="loading-text">Không có đạo diễn nào.</td></tr>`;
        return;
    }
    tbody.innerHTML = list.map(d => `
        <tr>
            <td><img src="../${d.photo || 'assets/images/person-default.png'}" alt="${d.director_name}" style="border-radius:50%;width:42px;height:42px;object-fit:cover;"></td>
            <td>${d.director_name}</td>
            <td>${d.movie_count}</td>
            <td>
                <div class="table-actions">
                    <button title="Sửa" onclick='openEdit(${JSON.stringify(d)})'>✏️</button>
                    <button title="Xóa" onclick="askDelete(${d.director_id})">🗑️</button>
                </div>
            </td>
        </tr>
    `).join("");
}

function initSearch() {
    document.getElementById("searchInputAdmin").addEventListener("input", (e) => {
        const kw = e.target.value.trim().toLowerCase();
        renderTable(allDirectors.filter(d => d.director_name.toLowerCase().includes(kw)));
    });
}

function initAddButton() {
    document.getElementById("addBtn").addEventListener("click", () => {
        document.getElementById("formModalTitle").textContent = "Thêm đạo diễn";
        document.getElementById("itemId").value = "";
        document.getElementById("itemName").value = "";
        document.getElementById("itemPhoto").value = "";
        document.getElementById("formError").textContent = "";
        document.getElementById("formModal").classList.add("active");
    });
}

function openEdit(director) {
    document.getElementById("formModalTitle").textContent = "Sửa đạo diễn";
    document.getElementById("itemId").value = director.director_id;
    document.getElementById("itemName").value = director.director_name;
    document.getElementById("itemPhoto").value = director.photo || "";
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
        const photo = document.getElementById("itemPhoto").value.trim();
        const errorEl = document.getElementById("formError");

        if (name === "") { errorEl.textContent = "Vui lòng nhập tên đạo diễn."; return; }

        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/directors.php`, {
                method: id ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(id
                    ? { director_id: parseInt(id), director_name: name, photo }
                    : { director_name: name, photo })
            });
            const json = await res.json();
            if (json.success) {
                showToast(id ? "Đã cập nhật đạo diễn" : "Đã thêm đạo diễn");
                document.getElementById("formModal").classList.remove("active");
                loadDirectors();
            } else {
                errorEl.textContent = json.message;
            }
        } catch (err) {
            errorEl.textContent = "Lỗi kết nối máy chủ.";
        }
    });
}

function askDelete(id) {
    directorToDelete = id;
    document.getElementById("deleteModal").classList.add("active");
}

function initDeleteEvents() {
    document.getElementById("cancelDeleteBtn").addEventListener("click", () => {
        document.getElementById("deleteModal").classList.remove("active");
        directorToDelete = null;
    });

    document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
        if (!directorToDelete) return;
        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/directors.php?id=${directorToDelete}`, { method: "DELETE" });
            const json = await res.json();
            showToast(json.success ? "Đã xóa đạo diễn" : json.message, json.success ? "info" : "error");
            loadDirectors();
        } catch (err) {
            showToast("Lỗi khi xóa", "error");
        } finally {
            document.getElementById("deleteModal").classList.remove("active");
            directorToDelete = null;
        }
    });
}
