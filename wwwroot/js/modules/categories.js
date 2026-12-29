// ==========================================
// QUẢN LÝ LOẠI HÀNG
// ==========================================

let categoriesList = [];
let editingCategoryID = null;

async function loadCategories() {
    try {
        const data = await chrome.webview.hostObjects.CategoryService.GetCategories();
        categoriesList = JSON.parse(data);
        renderCategoryTable(categoriesList);
    } catch (ex) {
        console.error('Lỗi tải danh sách loại hàng:', ex);
        alert('❌ Lỗi tải danh sách loại hàng: ' + ex.message);
    }
}

function renderCategoryTable(categories) {
    const tbody = document.getElementById('categoryTableBody');
    tbody.innerHTML = '';

    if (!categories || categories.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#94a3b8;">Chưa có dữ liệu loại hàng</td></tr>';
        return;
    }

    categories.forEach(cat => {
        const tr = document.createElement('tr');
        const isAdmin = currentUser && currentUser.isAdmin;
        tr.innerHTML = `
            <td><b>${cat.categoryID}</b></td>
            <td>${cat.categoryName}</td>
            <td style="max-width:300px;word-wrap:break-word;">${cat.description || ''}</td>
            <td>
                <button onclick="openEditCategory('${cat.categoryID}')" style="padding:3px 12px;border:1px solid #b5d8d6;border-radius:4px;background:#b5d8d6;color:#2d3a5e;cursor:pointer;font-size:11px;font-weight:600;${isAdmin ? '' : 'display:none;'}">
                    ✏️ Sửa
                </button>
            </td>`;
        tbody.appendChild(tr);
    });
}

function openEditCategory(categoryID) {
    if (!currentUser || !currentUser.isAdmin) {
        alert('Bạn không có quyền chỉnh sửa.');
        return;
    }
    const cat = categoriesList.find(c => c.categoryID === categoryID);
    if (!cat) { alert('Không tìm thấy loại hàng.'); return; }

    editingCategoryID = categoryID;
    document.getElementById('editCategoryCode').value = cat.categoryID;
    document.getElementById('editCategoryName').value = cat.categoryName;
    document.getElementById('editCategoryDesc').value = cat.description || '';
    document.getElementById('editCategoryError').style.display = 'none';
    document.getElementById('editCategoryModal').classList.add('show');
}

function closeEditCategory() {
    document.getElementById('editCategoryModal').classList.remove('show');
    editingCategoryID = null;
}

async function saveCategoryDescription() {
    const description = document.getElementById('editCategoryDesc').value.trim();
    const errEl = document.getElementById('editCategoryError');

    try {
        const result = await chrome.webview.hostObjects.CategoryService.UpdateCategory(editingCategoryID, description);
        if (result === 'success') {
            alert('✅ Cập nhật mô tả thành công!');
            closeEditCategory();
            loadCategories();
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