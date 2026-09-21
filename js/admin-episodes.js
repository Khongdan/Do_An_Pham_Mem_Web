/* ============================================================
   ADMIN-EPISODES.JS
   Chịu trách nhiệm riêng cho admin/episodes.html:
   - Bước 1: tải danh sách phim loại 'series' để đổ vào dropdown chọn phim
   - Bước 2: khi chọn 1 phim, tải danh sách tập của phim đó
   - Thêm / sửa / xóa tập phim qua api/admin/episodes.php
   ============================================================ */

let currentSeriesId = null;
let episodeToDelete = null;

document.addEventListener("DOMContentLoaded", async () => {
    const hasAccess = await checkAdminAccess();
    if (!hasAccess) return;

    document.getElementById("pageContent").style.display = "block";
    loadSeriesOptions();
    initSeriesSelect();
    initAddButton();
    initFormEvents();
    initDeleteEvents();
    initEpisodeVideoUpload();
});

// ---------- UPLOAD FILE VIDEO THẬT CHO TẬP PHIM ----------
// Video được lưu vào assets/videos/series/{movie_id}/ - cần biết currentSeriesId trước khi upload,
// nên không dùng thẳng bindAdminUpload() (vốn dùng extraFields cố định) mà tự xử lý ở đây.
function initEpisodeVideoUpload() {
    document.getElementById("episodeVideoFile").addEventListener("change", async (e) => {
        const file = e.target.files[0];
        const statusEl = document.getElementById("episodeVideoStatus");
        if (!file) return;

        if (!currentSeriesId) {
            statusEl.textContent = "Vui lòng chọn phim bộ trước khi upload video.";
            statusEl.className = "upload-status error";
            e.target.value = "";
            return;
        }

        const fileSizeMB = file.size / 1024 / 1024;
        if (fileSizeMB > 500) {
            const proceed = confirm(
                `File này nặng ${(fileSizeMB / 1024).toFixed(2)}GB - upload qua trình duyệt với file lớn cỡ này ` +
                `dễ bị gián đoạn giữa chừng (mất mạng, treo tab, timeout).\n\n` +
                `Khuyến nghị: hãy Hủy, copy file này trực tiếp vào assets/videos/series/${currentSeriesId}/, ` +
                `rồi gõ tay đường dẫn vào ô text (xem README mục 6).\n\n` +
                `Bấm OK nếu vẫn muốn thử upload qua trình duyệt, hoặc Hủy để dùng cách copy thủ công.`
            );
            if (!proceed) {
                e.target.value = "";
                return;
            }
        }

        statusEl.textContent = "Đang tải lên... (file lớn có thể mất nhiều thời gian)";
        statusEl.className = "upload-status uploading";

        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_type", "video_episode");
        formData.append("movie_id", currentSeriesId);

        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/upload.php`, { method: "POST", body: formData });
            const json = await res.json();

            if (json.success) {
                document.getElementById("episodeVideoUrl").value = json.path;
                statusEl.textContent = "✓ Đã tải lên: " + json.path;
                statusEl.className = "upload-status success";
            } else {
                statusEl.textContent = json.message;
                statusEl.className = "upload-status error";
            }
        } catch (err) {
            statusEl.textContent = "Lỗi khi tải file lên máy chủ (có thể do file quá lớn bị gián đoạn giữa chừng). Hãy thử cách copy file thủ công - xem README mục 6.";
            statusEl.className = "upload-status error";
        }
    });
}

async function loadSeriesOptions() {
    const select = document.getElementById("seriesSelect");
    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/episodes.php`);
        const json = await res.json();

        select.innerHTML = `<option value="">-- Chọn phim bộ --</option>` +
            json.data.map(m => `<option value="${m.movie_id}">${m.title} (${m.episode_count} tập)</option>`).join("");
    } catch (err) {
        console.error("Lỗi tải danh sách phim bộ:", err);
    }
}

function initSeriesSelect() {
    document.getElementById("seriesSelect").addEventListener("change", (e) => {
        currentSeriesId = e.target.value ? parseInt(e.target.value) : null;
        const addBtn = document.getElementById("addEpisodeBtn");
        const wrap = document.getElementById("episodeTableWrap");
        const emptyMsg = document.getElementById("noSeriesSelected");

        if (currentSeriesId) {
            addBtn.style.display = "inline-flex";
            wrap.style.display = "block";
            emptyMsg.style.display = "none";
            loadEpisodes();
        } else {
            addBtn.style.display = "none";
            wrap.style.display = "none";
            emptyMsg.style.display = "block";
        }
    });
}

async function loadEpisodes() {
    const tbody = document.getElementById("episodeTableBody");
    tbody.innerHTML = `<tr><td colspan="5" class="loading-text">Đang tải...</td></tr>`;

    try {
        const res = await fetch(`${ADMIN_ADMIN_API_BASE}/episodes.php?movie_id=${currentSeriesId}`);
        const json = await res.json();

        if (json.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="loading-text">Chưa có tập phim nào.</td></tr>`;
            return;
        }

        tbody.innerHTML = json.data.map(ep => `
            <tr>
                <td>Tập ${ep.episode_number}</td>
                <td>${ep.episode_title || "—"}</td>
                <td style="max-width:220px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${ep.video_url}</td>
                <td>${ep.duration || "—"}</td>
                <td>
                    <div class="table-actions">
                        <button title="Sửa" onclick='openEdit(${JSON.stringify(ep)})'>✏️</button>
                        <button title="Xóa" onclick="askDelete(${ep.episode_id})">🗑️</button>
                    </div>
                </td>
            </tr>
        `).join("");
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="5" class="loading-text">Lỗi tải dữ liệu.</td></tr>`;
    }
}

function initAddButton() {
    document.getElementById("addEpisodeBtn").addEventListener("click", () => {
        document.getElementById("formModalTitle").textContent = "Thêm tập mới";
        document.getElementById("episodeId").value = "";
        document.getElementById("episodeNumber").value = "";
        document.getElementById("episodeTitle").value = "";
        document.getElementById("episodeVideoUrl").value = "";
        document.getElementById("episodeDuration").value = "";
        document.getElementById("formError").textContent = "";
        document.getElementById("episodeVideoStatus").textContent = "";
        document.getElementById("episodeVideoStatus").className = "upload-status";
        document.getElementById("formModal").classList.add("active");
    });
}

function openEdit(ep) {
    document.getElementById("formModalTitle").textContent = "Sửa tập phim";
    document.getElementById("episodeId").value = ep.episode_id;
    document.getElementById("episodeNumber").value = ep.episode_number;
    document.getElementById("episodeTitle").value = ep.episode_title || "";
    document.getElementById("episodeVideoUrl").value = ep.video_url;
    document.getElementById("episodeDuration").value = ep.duration || "";
    document.getElementById("formError").textContent = "";
    document.getElementById("formModal").classList.add("active");
}

function initFormEvents() {
    document.getElementById("cancelFormBtn").addEventListener("click", () => {
        document.getElementById("formModal").classList.remove("active");
    });

    document.getElementById("itemForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const errorEl = document.getElementById("formError");
        const id = document.getElementById("episodeId").value;

        const payload = {
            movie_id: currentSeriesId,
            episode_number: document.getElementById("episodeNumber").value,
            episode_title: document.getElementById("episodeTitle").value.trim(),
            video_url: document.getElementById("episodeVideoUrl").value.trim(),
            duration: document.getElementById("episodeDuration").value
        };
        if (id) payload.episode_id = parseInt(id);

        if (!payload.episode_number || payload.video_url === "") {
            errorEl.textContent = "Vui lòng nhập số tập và video URL.";
            return;
        }

        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/episodes.php`, {
                method: id ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const json = await res.json();
            if (json.success) {
                showToast(id ? "Đã cập nhật tập phim" : "Đã thêm tập phim");
                document.getElementById("formModal").classList.remove("active");
                loadEpisodes();
                loadSeriesOptions();
            } else {
                errorEl.textContent = json.message;
            }
        } catch (err) {
            errorEl.textContent = "Lỗi kết nối máy chủ.";
        }
    });
}

function askDelete(id) {
    episodeToDelete = id;
    document.getElementById("deleteModal").classList.add("active");
}

function initDeleteEvents() {
    document.getElementById("cancelDeleteBtn").addEventListener("click", () => {
        document.getElementById("deleteModal").classList.remove("active");
        episodeToDelete = null;
    });

    document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
        if (!episodeToDelete) return;
        try {
            const res = await fetch(`${ADMIN_ADMIN_API_BASE}/episodes.php?id=${episodeToDelete}`, { method: "DELETE" });
            const json = await res.json();
            showToast(json.success ? "Đã xóa tập phim" : json.message, json.success ? "info" : "error");
            loadEpisodes();
            loadSeriesOptions();
        } catch (err) {
            showToast("Lỗi khi xóa", "error");
        } finally {
            document.getElementById("deleteModal").classList.remove("active");
            episodeToDelete = null;
        }
    });
}
