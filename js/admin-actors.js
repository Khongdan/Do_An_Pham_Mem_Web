/* ============================================================
   ADMIN-ACTORS.JS
   Chịu trách nhiệm riêng cho admin/actors.html:
   - Tải danh sách diễn viên (kèm số phim tham gia)
   - Thêm / sửa / xóa diễn viên qua api/admin/actors.php
   ============================================================ */

let allActors = [];
let actorToDelete = null;

document.addEventListener("DOMContentLoaded", async () => {
    const hasAccess = await checkAdminAccess();
    if (!hasAccess) return;

    document.getElementById("pageContent").style.display = "block";
    loadActors();
    initSearch();
    initAddButton();
    initFormEvents();
    initDeleteEvents();
    bindAdminUpload("itemPhotoFile", "person", "itemPhoto", "itemPhotoStatus");
});

async function loadActors() {
    const tbody = document.getElementById("tableBody");
    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/actors.php`);
        const json = await res.json();
        allActors = json.data;
        renderTable(allActors);
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="4" class="loading-text">Lỗi tải dữ liệu.</td></tr>`;
    }
}

function renderTable(list) {
    const tbody = document.getElementById("tableBody");
    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="loading-text">Không có diễn viên nào.</td></tr>`;
        return;
    }
    tbody.innerHTML = list.map(a => `
        <tr>
            <td><img src="../${a.photo || 'assets/images/person-default.png'}" alt="${a.actor_name}" style="border-radius:50%;width:42px;height:42px;object-fit:cover;"></td>
            <td>${a.actor_name}</td>
            <td>${a.movie_count}</td>
            <td>
                <div class="table-actions">
                    <button title="Sửa" onclick='openEdit(${JSON.stringify(a)})'>✏️</button>
                    <button title="Xóa" onclick="askDelete(${a.actor_id})">🗑️</button>
                </div>
            </td>
        </tr>
    `).join("");
}

function initSearch() {
    document.getElementById("searchInputAdmin").addEventListener("input", (e) => {
        const kw = e.target.value.trim().toLowerCase();
        renderTable(allActors.filter(a => a.actor_name.toLowerCase().includes(kw)));
    });
}

function initAddButton() {
    document.getElementById("addBtn").addEventListener("click", () => {
        document.getElementById("formModalTitle").textContent = "Thêm diễn viên";
        document.getElementById("itemId").value = "";
        document.getElementById("itemName").value = "";
        document.getElementById("itemPhoto").value = "";
        document.getElementById("formError").textContent = "";
        document.getElementById("formModal").classList.add("active");
    });
}

function openEdit(actor) {
    document.getElementById("formModalTitle").textContent = "Sửa diễn viên";
    document.getElementById("itemId").value = actor.actor_id;
    document.getElementById("itemName").value = actor.actor_name;
    document.getElementById("itemPhoto").value = actor.photo || "";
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

        if (name === "") { errorEl.textContent = "Vui lòng nhập tên diễn viên."; return; }

        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/actors.php`, {
                method: id ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(id
                    ? { actor_id: parseInt(id), actor_name: name, photo }
                    : { actor_name: name, photo })
            });
            const json = await res.json();
            if (json.success) {
                showToast(id ? "Đã cập nhật diễn viên" : "Đã thêm diễn viên");
                document.getElementById("formModal").classList.remove("active");
                loadActors();
            } else {
                errorEl.textContent = json.message;
            }
        } catch (err) {
            errorEl.textContent = "Lỗi kết nối máy chủ.";
        }
    });
}

function askDelete(id) {
    actorToDelete = id;
    document.getElementById("deleteModal").classList.add("active");
}

function initDeleteEvents() {
    document.getElementById("cancelDeleteBtn").addEventListener("click", () => {
        document.getElementById("deleteModal").classList.remove("active");
        actorToDelete = null;
    });

    document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
        if (!actorToDelete) return;
        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/actors.php?id=${actorToDelete}`, { method: "DELETE" });
            const json = await res.json();
            showToast(json.success ? "Đã xóa diễn viên" : json.message, json.success ? "info" : "error");
            loadActors();
        } catch (err) {
            showToast("Lỗi khi xóa", "error");
        } finally {
            document.getElementById("deleteModal").classList.remove("active");
            actorToDelete = null;
        }
    });
}
