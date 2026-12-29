// ==========================================
// AUTH - ĐĂNG NHẬP / ĐĂNG XUẤT
// ==========================================

let isLoggedIn = false;
let currentUser = null;

function showLogin() {
    if (isLoggedIn) return;
    document.getElementById('loginOverlay').classList.add('show');
    document.getElementById('loginUser').focus();
}

function hideLogin() {
    document.getElementById('loginOverlay').classList.remove('show');
}

async function doLogin() {
    const user = document.getElementById('loginUser').value.trim();
    const pass = document.getElementById('loginPass').value.trim();
    const err = document.getElementById('loginError');

    if (!user || !pass) {
        err.textContent = '❌ Vui lòng nhập đầy đủ thông tin!';
        err.style.display = 'block';
        return;
    }

    try {
        const result = await chrome.webview.hostObjects.LoginHelper.Login(user, pass);

        if (result === null) {
            err.textContent = '❌ Sai tên đăng nhập hoặc mật khẩu!';
            err.style.display = 'block';
            return;
        }
        if (result === "locked") {
            err.textContent = '❌ Tài khoản đã bị khóa!';
            err.style.display = 'block';
            return;
        }
        if (result.startsWith("error:")) {
            err.textContent = '❌ Lỗi hệ thống: ' + result.substring(6);
            err.style.display = 'block';
            return;
        }

        const data = JSON.parse(result);
        const acc = {
            fullName: data.fullName,
            role: data.isAdmin ? 'Admin' : 'Nhân viên',
            userID: data.userID,
            isAdmin: data.isAdmin
        };

        err.style.display = 'none';
        hideLogin();
        loginSuccess(user, acc);
    } catch (ex) {
        err.textContent = '❌ Lỗi kết nối đến server: ' + ex.message;
        err.style.display = 'block';
    }
}



function loginSuccess(u, acc) {
    isLoggedIn = true;
    currentUser = { username: u, ...acc };

    document.getElementById('sidebar').classList.remove('hidden');
    document.getElementById('userDisplay').innerHTML = '🧑 ';

    const btn = document.getElementById('loginBtn');
    btn.textContent = acc.fullName;
    btn.classList.add('logged-in');
    btn.onclick = null;

    document.getElementById('userInfo').style.display = 'block';
    document.getElementById('userFullName').textContent = acc.fullName + ' (' + acc.userID + ')';
    document.getElementById('userRole').textContent = acc.role;
    document.getElementById('navUsers').style.display = acc.role === 'Nhân viên' ? 'none' : 'block';

    if (document.getElementById('users').classList.contains('on')) loadUserList();
    if (document.getElementById('categories').classList.contains('on')) loadCategories();
    if (document.getElementById('locations').classList.contains('on')) loadLocations();
    if (document.getElementById('in').classList.contains('on')) loadReceipts();
    if (document.getElementById('inv').classList.contains('on')) loadInventorySummary();

    go('dash', document.querySelector('.nav.on'));
}

async function doLogout() {
    if (!confirm('Bạn có chắc muốn đăng xuất?')) return;

    try {
        await chrome.webview.hostObjects.LoginHelper.Logout();
    } catch (ex) {
        alert('Không thể đăng xuất: ' + ex.message);
        return;
    }

    isLoggedIn = false;
    currentUser = null;
    resetDataLoaded();

    if (typeof resetReportUI === 'function') {
        resetReportUI();
    }

    // ⭐ XÓA TRẮNG Ô ĐĂNG NHẬP KHI LOGOUT
    const loginUserEl = document.getElementById('loginUser');
    const loginPassEl = document.getElementById('loginPass');
    const loginErrorEl = document.getElementById('loginError');

    if (loginUserEl) loginUserEl.value = '';
    if (loginPassEl) loginPassEl.value = '';
    if (loginErrorEl) loginErrorEl.style.display = 'none';

    document.getElementById('sidebar').classList.add('hidden');
    document.getElementById('userDisplay').innerHTML = '🧑 Khách';

    const btn = document.getElementById('loginBtn');
    btn.textContent = '🔐 Đăng nhập';
    btn.classList.remove('logged-in');
    btn.onclick = showLogin;

    document.getElementById('userInfo').style.display = 'none';
    document.getElementById('navUsers').style.display = 'block';

    go('dash', document.querySelector('.nav.on'));
}