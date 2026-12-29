// ==========================================
// QUẢN LÝ NGƯỜI DÙNG
// ==========================================

let usersList = [];
let editingUserID = null;
let resetUserID = null;

async function loadUserList() {
    try {
        const data = await chrome.webview.hostObjects.UserService.GetUsers();
        usersList = JSON.parse(data);
        renderUserTable(usersList);
    } catch (ex) {
        console.error('Lỗi tải danh sách user:', ex);
    }
}

function renderUserTable(users) {
    const tbody = document.getElementById('userTableBody');
    tbody.innerHTML = '';

    if (!users || users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#94a3b8;">Chưa có người dùng</td></tr>';
        return;
    }

    users.forEach(u => {
        const tr = document.createElement('tr');
        const statusText = u.status === 1 ? 'Hoạt động' : 'Đã khóa';
        const statusClass = u.status === 1 ? 'green' : 'orange';
        const roleText = u.isAdmin ? 'Admin' : 'Nhân viên';
        const roleClass = u.isAdmin ? 'blue' : '';

        let actionsHtml = '';
        if (currentUser && currentUser.isAdmin) {
            // ⭐ Nếu là chính mình HOẶC là Admin khác thì không cho khóa
            if (u.userID !== currentUser.userID && u.isAdmin) {
                actionsHtml = `
                    <div style="display:flex;gap:6px;align-items:center;justify-content:flex-start;">
                        <button onclick="openEditUser('${u.userID}')" style="padding:3px 10px;border:1px solid #b5d8d6;border-radius:4px;background:#b5d8d6;color:#2d3a5e;cursor:pointer;font-size:11px;font-weight:600;white-space:nowrap;">✏️ Sửa</button>
                        <button onclick="openResetPassword('${u.userID}')" style="padding:3px 10px;border:1px solid #fad6b3;border-radius:4px;background:#fad6b3;color:#8a6a3a;cursor:pointer;font-size:11px;font-weight:600;white-space:nowrap;">🔑 Reset</button>
                        <span style="font-size:11px;color:#059669;white-space:nowrap;font-weight:600;"> Admin (Không thể khóa)</span>
                    </div>`;
            }
            else if (u.userID !== currentUser.userID) {
                actionsHtml = `
                    <div style="display:flex;gap:6px;align-items:center;justify-content:flex-start;">
                        <button onclick="openEditUser('${u.userID}')" style="padding:3px 10px;border:1px solid #b5d8d6;border-radius:4px;background:#b5d8d6;color:#2d3a5e;cursor:pointer;font-size:11px;font-weight:600;white-space:nowrap;">✏️ Sửa</button>
                        <button onclick="openResetPassword('${u.userID}')" style="padding:3px 10px;border:1px solid #fad6b3;border-radius:4px;background:#fad6b3;color:#8a6a3a;cursor:pointer;font-size:11px;font-weight:600;white-space:nowrap;">🔑 Reset</button>
                        <button onclick="toggleLock('${u.userID}', ${u.status})" style="padding:3px 10px;border:1px solid #dce4ec;border-radius:4px;background:white;cursor:pointer;font-size:11px;white-space:nowrap;">
                            ${u.status === 1 ? '🔒 Khóa' : '🔓 Mở khóa'}
                        </button>
                    </div>`;
            } else {
                actionsHtml = `
                    <div style="display:flex;gap:6px;align-items:center;justify-content:flex-start;">
                        <button onclick="openEditUser('${u.userID}')" style="padding:3px 10px;border:1px solid #b5d8d6;border-radius:4px;background:#b5d8d6;color:#2d3a5e;cursor:pointer;font-size:11px;font-weight:600;white-space:nowrap;">✏️ Sửa</button>
                        <span style="font-size:11px;color:#94a3b8;white-space:nowrap;"> Không thể khóa (Bản thân)</span>
                    </div>`;
            }
        }

        tr.innerHTML = `
            <td><b>${u.userID}</b></td>
            <td>${u.fullName}</td>
            <td>${u.username}</td>
            <td><span class="badge ${roleClass}">${roleText}</span></td>
            <td><span class="badge ${statusClass}">${statusText}</span></td>
            <td>${actionsHtml}</td>`;
        tbody.appendChild(tr);
    });

    const actionsHeader = document.getElementById('actionsHeader');
    if (currentUser && currentUser.isAdmin) {
        actionsHeader.style.display = 'table-cell';
        document.getElementById('btnAddUser').style.display = 'inline-block';
    } else {
        actionsHeader.style.display = 'none';
        document.getElementById('btnAddUser').style.display = 'none';
    }
}

function filterUsers() {
    const keyword = document.getElementById('searchUser').value.toLowerCase();
    if (!keyword) { renderUserTable(usersList); return; }
    const filtered = usersList.filter(u =>
        u.userID.toLowerCase().includes(keyword) ||
        u.fullName.toLowerCase().includes(keyword) ||
        u.username.toLowerCase().includes(keyword)
    );
    renderUserTable(filtered);
}

function showAddUser() {
    if (!currentUser || !currentUser.isAdmin) {
        alert('Bạn không có quyền thêm người dùng.');
        return;
    }
    document.getElementById('addUserModal').classList.add('show');
    document.getElementById('newEmpCode').value = '';
    document.getElementById('newFullName').value = '';
    document.getElementById('newUsername').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('newIsAdmin').checked = false;
    document.getElementById('addUserError').style.display = 'none';
}

function closeAddUser() {
    document.getElementById('addUserModal').classList.remove('show');
}

async function saveNewUser() {
    const empCode = document.getElementById('newEmpCode').value.trim();
    const fullName = document.getElementById('newFullName').value.trim();
    const username = document.getElementById('newUsername').value.trim();
    const password = document.getElementById('newPassword').value.trim();
    const isAdmin = document.getElementById('newIsAdmin').checked;
    const errEl = document.getElementById('addUserError');

    if (!empCode || !fullName || !username || !password) {
        errEl.textContent = '❌ Vui lòng nhập đầy đủ thông tin!';
        errEl.style.display = 'block';
        return;
    }

    try {
        const result = await chrome.webview.hostObjects.UserService.AddUser(empCode, fullName, username, password, isAdmin);
        if (result === 'success') {
            alert('✅ Thêm người dùng thành công!');
            closeAddUser();
            loadUserList();
        } else if (result.startsWith('error:')) {
            errEl.textContent = '❌ ' + result.substring(6);
            errEl.style.display = 'block';
        } else {
            errEl.textContent = '❌ Lỗi không xác định';
            errEl.style.display = 'block';
        }
    } catch (ex) {
        errEl.textContent = '❌ Lỗi kết nối: ' + ex.message;
        errEl.style.display = 'block';
    }
}

async function toggleLock(userID, currentStatus) {
    if (!currentUser || !currentUser.isAdmin) {
        alert('Bạn không có quyền thực hiện.');
        return;
    }
    if (userID === currentUser.userID) {
        alert('⚠️ Bạn không thể khóa hoặc mở khóa tài khoản của chính mình!');
        return;
    }
    const targetUser = usersList.find(u => u.userID === userID);
    if (targetUser && targetUser.isAdmin && currentStatus === 1) {
        alert('⚠️ Không thể khóa tài khoản Admin!');
        return;
    }
    const action = currentStatus === 1 ? 'LockUser' : 'UnlockUser';
    const confirmMsg = currentStatus === 1 ? 'Bạn có chắc muốn khóa tài khoản này?' : 'Bạn có chắc muốn mở khóa?';
    if (!confirm(confirmMsg)) return;

    try {
        const result = await chrome.webview.hostObjects.UserService[action](userID);
        if (result === 'success') {
            alert('✅ Thành công!');
            loadUserList();
        } else if (result.startsWith('error:')) {
            alert('❌ ' + result.substring(6));
        } else {
            alert('❌ ' + result);
        }
    } catch (ex) {
        alert('❌ Lỗi: ' + ex.message);
    }
}

// ===== SỬA THÔNG TIN TÀI KHOẢN =====
async function openEditUser(userID) {
    if (!currentUser || !currentUser.isAdmin) {
        alert('Bạn không có quyền thực hiện.');
        return;
    }
    const user = usersList.find(u => u.userID === userID);
    if (!user) { alert('Không tìm thấy người dùng.'); return; }

    editingUserID = userID;
    document.getElementById('editUserID').value = user.userID;
    document.getElementById('editFullName').value = user.fullName;
    document.getElementById('editUsername').value = user.username;
    document.getElementById('editUserError').style.display = 'none';
    document.getElementById('editUserModal').classList.add('show');
}

function closeEditUser() {
    document.getElementById('editUserModal').classList.remove('show');
    editingUserID = null;
}

async function saveEditUser() {
    const fullName = document.getElementById('editFullName').value.trim();
    const username = document.getElementById('editUsername').value.trim();
    const errEl = document.getElementById('editUserError');

    if (!fullName || !username) {
        errEl.textContent = '❌ Vui lòng nhập đầy đủ thông tin!';
        errEl.style.display = 'block';
        return;
    }

    try {
        const result = await chrome.webview.hostObjects.UserService.UpdateUser(editingUserID, fullName, username);
        if (result === 'success') {
            alert('✅ Cập nhật thông tin thành công!');
            closeEditUser();
            loadUserList();
        } else if (result.startsWith('error:')) {
            errEl.textContent = '❌ ' + result.substring(6);
            errEl.style.display = 'block';
        } else {
            errEl.textContent = '❌ Lỗi không xác định';
            errEl.style.display = 'block';
        }
    } catch (ex) {
        errEl.textContent = '❌ Lỗi kết nối: ' + ex.message;
        errEl.style.display = 'block';
    }
}

// ===== RESET MẬT KHẨU =====
async function openResetPassword(userID) {
    if (!currentUser || !currentUser.isAdmin) {
        alert('Bạn không có quyền thực hiện.');
        return;
    }
    if (userID === currentUser.userID) {
        alert('⚠️ Bạn không thể reset mật khẩu của chính mình!');
        return;
    }
    const user = usersList.find(u => u.userID === userID);
    if (!user) { alert('Không tìm thấy người dùng.'); return; }

    resetUserID = userID;
    document.getElementById('resetUserID').value = user.userID;
    document.getElementById('resetFullName').value = user.fullName;
    document.getElementById('resetNewPassword').value = '';
    document.getElementById('resetPasswordError').style.display = 'none';
    document.getElementById('resetPasswordModal').classList.add('show');
}

function closeResetPassword() {
    document.getElementById('resetPasswordModal').classList.remove('show');
    resetUserID = null;
}

async function saveResetPassword() {
    const newPassword = document.getElementById('resetNewPassword').value.trim();
    const errEl = document.getElementById('resetPasswordError');

    if (!newPassword || newPassword.length < 4) {
        errEl.textContent = '❌ Mật khẩu mới phải có ít nhất 6 ký tự!';
        errEl.style.display = 'block';
        return;
    }

    try {
        const result = await chrome.webview.hostObjects.UserService.ResetPassword(resetUserID, newPassword);
        if (result === 'success') {
            alert('✅ Reset mật khẩu thành công!');
            closeResetPassword();
        } else if (result.startsWith('error:')) {
            errEl.textContent = '❌ ' + result.substring(6);
            errEl.style.display = 'block';
        } else {
            errEl.textContent = '❌ Lỗi không xác định';
            errEl.style.display = 'block';
        }
    } catch (ex) {
        errEl.textContent = '❌ Lỗi kết nối: ' + ex.message;
        errEl.style.display = 'block';
    }
}

// ===== ĐỔI MẬT KHẨU (NGƯỜI DÙNG) =====
function openChangePassword() {
    if (!currentUser) { alert('Vui lòng đăng nhập.'); return; }
    document.getElementById('oldPassword').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmNewPassword').value = '';
    document.getElementById('changePasswordError').style.display = 'none';
    document.getElementById('changePasswordModal').classList.add('show');
}

function closeChangePassword() {
    document.getElementById('changePasswordModal').classList.remove('show');
}

async function saveChangePassword() {
    const oldPassword = document.getElementById('oldPassword').value.trim();
    const newPassword = document.getElementById('changeNewPassword').value.trim();
    const confirmPassword = document.getElementById('confirmNewPassword').value.trim();
    const errEl = document.getElementById('changePasswordError');

    if (!oldPassword || !newPassword || !confirmPassword) {
        errEl.textContent = '❌ Vui lòng nhập đầy đủ thông tin!';
        errEl.style.display = 'block';
        return;
    }
    if (newPassword.length < 4) {
        errEl.textContent = '❌ Mật khẩu mới phải có ít nhất 6 ký tự!';
        errEl.style.display = 'block';
        return;
    }
    if (newPassword !== confirmPassword) {
        errEl.textContent = '❌ Mật khẩu xác nhận không khớp!';
        errEl.style.display = 'block';
        return;
    }

    try {
        const result = await chrome.webview.hostObjects.UserService.ChangePassword(currentUser.username, oldPassword, newPassword);
        if (result === 'success') {
            alert('✅ Đổi mật khẩu thành công!');
            closeChangePassword();
        } else if (result.startsWith('error:')) {
            errEl.textContent = '❌ ' + result.substring(6);
            errEl.style.display = 'block';
        } else {
            errEl.textContent = '❌ Lỗi không xác định';
            errEl.style.display = 'block';
        }
    } catch (ex) {
        errEl.textContent = '❌ Lỗi kết nối: ' + ex.message;
        errEl.style.display = 'block';
    }
}