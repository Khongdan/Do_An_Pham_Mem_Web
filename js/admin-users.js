/* ============================================================
   ADMIN-USERS.JS
   Chịu trách nhiệm riêng cho admin/users.html:
   - Tải danh sách user (tìm kiếm + phân trang)
   - Đổi vai trò user <-> admin bằng dropdown ngay trong bảng
   - Xóa user (có modal xác nhận)
   ============================================================ */

let adminUserPage = 1;
let userToDelete = null;
let currentAdminUserId = null; // user_id của admin đang đăng nhập, dùng để tự bảo vệ chính mình trên UI

document.addEventListener("DOMContentLoaded", async () => {
    const hasAccess = await checkAdminAccess();
    if (!hasAccess) return;

    // Lấy user_id của chính admin đang đăng nhập để vô hiệu hóa nút thao tác lên chính mình
    try {
        const sessionRes = await fetch(`${ADMIN_API_BASE}/session-check.php`);
        const sessionJson = await sessionRes.json();
        if (sessionJson.success && sessionJson.loggedIn) {
            currentAdminUserId = sessionJson.user.user_id;
        }
    } catch (err) {
        console.warn("Không lấy được thông tin admin hiện tại:", err);
    }

    document.getElementById("pageContent").style.display = "block";
    loadUsers();
    initSearch();
    initDeleteEvents();
});

async function loadUsers() {
    const tbody = document.getElementById("tableBody");
    tbody.innerHTML = `<tr><td colspan="9" class="loading-text">Đang tải...</td></tr>`;

    const keyword = document.getElementById("searchInputAdmin").value.trim();
    const query = new URLSearchParams({ page: adminUserPage });
    if (keyword) query.set("keyword", keyword);

    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/users.php?${query.toString()}`);
        const json = await res.json();

        if (!json.success || json.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" class="loading-text">Không có người dùng nào.</td></tr>`;
            document.getElementById("adminPagination").innerHTML = "";
            return;
        }

        tbody.innerHTML = json.data.map(u => {
            const isSelfUser = isSelf(u.user_id);
            const isBanned = u.status === "banned";

            return `
            <tr>
                <td><img src="../${u.avatar || 'assets/images/avatar-default.png'}" alt="${u.username}" style="border-radius:50%;width:36px;height:36px;object-fit:cover;"></td>
                <td>${u.username}${isSelfUser ? ' <span style="color:var(--text-secondary);font-size:11px;">(bạn)</span>' : ""}</td>
                <td>${u.email}</td>
                <td>
                    <select onchange="changeUserRole(${u.user_id}, this.value)" ${isSelfUser ? "disabled" : ""}>
                        <option value="user" ${u.role === "user" ? "selected" : ""}>User</option>
                        <option value="admin" ${u.role === "admin" ? "selected" : ""}>Admin</option>
                    </select>
                </td>
                <td><span class="status-badge status-badge--${isBanned ? "inactive" : "active"}">${isBanned ? "Đã khóa" : "Hoạt động"}</span></td>
                <td>${u.favorite_count}</td>
                <td>${u.comment_count}</td>
                <td>${new Date(u.created_at).toLocaleDateString("vi-VN")}</td>
                <td>
                    <div class="table-actions">
                        <button title="${isBanned ? "Mở khóa tài khoản" : "Khóa tài khoản"}"
                                onclick="toggleUserStatus(${u.user_id}, '${isBanned ? "active" : "banned"}')"
                                ${isSelfUser ? "disabled" : ""}>${isBanned ? "🔓" : "🔒"}</button>
                        <button title="Xóa" onclick="askDelete(${u.user_id})" ${isSelfUser ? "disabled" : ""}>🗑️</button>
                    </div>
                </td>
            </tr>
        `;
        }).join("");

        renderAdminPagination(json.page, json.totalPages);
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="9" class="loading-text">Lỗi tải dữ liệu.</td></tr>`;
    }
}

// So sánh với user_id của admin đang đăng nhập (lấy được từ session-check lúc khởi chạy trang)
function isSelf(userId) {
    return currentAdminUserId !== null && parseInt(userId) === parseInt(currentAdminUserId);
}

async function toggleUserStatus(userId, newStatus) {
    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/users.php`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ user_id: userId, status: newStatus })
        });
        const json = await res.json();
        showToast(json.success ? json.message : json.message, json.success ? "info" : "error");
        loadUsers();
    } catch (err) {
        showToast("Lỗi khi cập nhật trạng thái", "error");
    }
}

async function changeUserRole(userId, role) {
    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/users.php`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ user_id: userId, role })
        });
        const json = await res.json();
        if (json.success) {
            showToast("Đã cập nhật vai trò");
        } else {
            showToast(json.message, "error");
            loadUsers(); // reload để reset dropdown về đúng giá trị cũ nếu bị từ chối
        }
    } catch (err) {
        showToast("Lỗi khi cập nhật vai trò", "error");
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
            adminUserPage = parseInt(btn.dataset.page);
            loadUsers();
        });
    });
}

function initSearch() {
    let debounce = null;
    document.getElementById("searchInputAdmin").addEventListener("input", () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
            adminUserPage = 1;
            loadUsers();
        }, 350);
    });
}

function askDelete(id) {
    userToDelete = id;
    document.getElementById("deleteModal").classList.add("active");
}

function initDeleteEvents() {
    document.getElementById("cancelDeleteBtn").addEventListener("click", () => {
        document.getElementById("deleteModal").classList.remove("active");
        userToDelete = null;
    });

    document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
        if (!userToDelete) return;
        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/users.php?id=${userToDelete}`, { method: "DELETE" });
            const json = await res.json();
            showToast(json.success ? "Đã xóa người dùng" : json.message, json.success ? "info" : "error");
            loadUsers();
        } catch (err) {
            showToast("Lỗi khi xóa người dùng", "error");
        } finally {
            document.getElementById("deleteModal").classList.remove("active");
            userToDelete = null;
        }
    });
}
