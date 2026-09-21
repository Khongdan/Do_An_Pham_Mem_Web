/* ============================================================
   AUTH.JS
   Chịu trách nhiệm: validate form phía client + gửi dữ liệu đến
   api/login.php và api/register.php.
   Dùng cho cả login.html và register.html (JS kiểm tra form nào
   tồn tại trên trang để gắn đúng sự kiện).
   ============================================================ */

// ---------- HÀM VALIDATE DÙNG CHUNG ----------
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function clearErrors(ids) {
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = "";
    });
}

// ---------- 1. XỬ LÝ FORM ĐĂNG NHẬP ----------
function initLoginForm() {
    const form = document.getElementById("loginForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearErrors(["usernameError", "passwordError", "loginError"]);

        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;

        let hasError = false;
        if (username === "") {
            document.getElementById("usernameError").textContent = "Vui lòng nhập tên đăng nhập";
            hasError = true;
        }
        if (password === "") {
            document.getElementById("passwordError").textContent = "Vui lòng nhập mật khẩu";
            hasError = true;
        }
        if (hasError) return;

        const submitBtn = document.getElementById("loginSubmitBtn");
        submitBtn.disabled = true;
        submitBtn.textContent = "Đang đăng nhập...";

        try {
            const res = await fetch(`${API_BASE}/login.php`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password })
            });
            const json = await res.json();

            if (json.success) {
                showToast("Đăng nhập thành công!");
                setTimeout(() => window.location.href = "index.html", 600);
            } else {
                document.getElementById("loginError").textContent = json.message;
            }
        } catch (err) {
            document.getElementById("loginError").textContent = "Lỗi kết nối máy chủ.";
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = "Đăng nhập";
        }
    });
}

// ---------- 2. XỬ LÝ FORM ĐĂNG KÝ ----------
function initRegisterForm() {
    const form = document.getElementById("registerForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearErrors(["regUsernameError", "regEmailError", "regPasswordError", "regConfirmError", "registerError"]);

        const username = document.getElementById("regUsername").value.trim();
        const email = document.getElementById("regEmail").value.trim();
        const password = document.getElementById("regPassword").value;
        const confirmPassword = document.getElementById("regConfirmPassword").value;

        let hasError = false;

        if (username.length < 3) {
            document.getElementById("regUsernameError").textContent = "Username phải có ít nhất 3 ký tự";
            hasError = true;
        }
        if (!isValidEmail(email)) {
            document.getElementById("regEmailError").textContent = "Email không hợp lệ";
            hasError = true;
        }
        if (password.length < 6) {
            document.getElementById("regPasswordError").textContent = "Mật khẩu phải có ít nhất 6 ký tự";
            hasError = true;
        }
        if (confirmPassword !== password) {
            document.getElementById("regConfirmError").textContent = "Mật khẩu xác nhận không khớp";
            hasError = true;
        }
        if (hasError) return;

        const submitBtn = document.getElementById("registerSubmitBtn");
        submitBtn.disabled = true;
        submitBtn.textContent = "Đang đăng ký...";

        try {
            const res = await fetch(`${API_BASE}/register.php`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, email, password })
            });
            const json = await res.json();

            if (json.success) {
                showToast("Đăng ký thành công! Đang chuyển đến trang đăng nhập...");
                setTimeout(() => window.location.href = "login.html", 1000);
            } else {
                document.getElementById("registerError").textContent = json.message;
            }
        } catch (err) {
            document.getElementById("registerError").textContent = "Lỗi kết nối máy chủ.";
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = "Đăng ký";
        }
    });
}

// ---------- 3. KHỞI CHẠY ----------
document.addEventListener("DOMContentLoaded", () => {
    initLoginForm();
    initRegisterForm();
});
