// ==========================================
// QUẢN LÝ HÀNG HÓA
// ==========================================

let productsList = [];
let filteredProducts = [];
let productsDropdownList = [];
let editingProductID = null;

async function loadProducts() {
    try {
        const data = await chrome.webview.hostObjects.ProductService.GetProducts();
        productsList = JSON.parse(data);
        filteredProducts = [...productsList];
        renderProductTable(filteredProducts);
    } catch (ex) {
        console.error('Lỗi tải hàng hóa:', ex);
        alert('❌ Lỗi tải hàng hóa: ' + ex.message);
    }
}

function filterProducts() {
    const category = document.getElementById('productCategoryFilter').value;
    const keyword = document.getElementById('searchProduct').value.trim().toLowerCase();

    filteredProducts = productsList.filter(item => {
        if (category !== 'all' && item.category !== category) return false;
        if (keyword) {
            return item.productID.toLowerCase().includes(keyword) ||
                item.productName.toLowerCase().includes(keyword) ||
                item.color.toLowerCase().includes(keyword);
        }
        return true;
    });

    renderProductTable(filteredProducts);
}

function renderProductTable(items) {
    const tbody = document.getElementById('productTableBody');
    const countEl = document.getElementById('productCount');
    tbody.innerHTML = '';

    if (countEl) countEl.textContent = `📊 ${items.length} sản phẩm`;

    if (!items || items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="12" style="text-align:center;color:#94a3b8;">Không có dữ liệu hàng hóa</td></tr>';
        return;
    }

    const isAdmin = currentUser && currentUser.isAdmin;

    items.forEach(item => {
        const tr = document.createElement('tr');
        const statusColor = item.status === 1 ? '#059669' : '#dc2626';
        const statusText = item.status === 1 ? 'Đang dùng' : 'Ngừng dùng';

        let actionsHtml = '';
        if (isAdmin) {
            actionsHtml = `
                <button onclick="openEditProduct('${item.productID}')" style="padding:2px 8px;border:1px solid #b5d8d6;border-radius:4px;background:#b5d8d6;color:#2d3a5e;cursor:pointer;font-size:10px;font-weight:600;">✏️ Sửa</button>
                <button onclick="toggleProductStatus('${item.productID}', ${item.status})" style="padding:2px 8px;border:1px solid ${item.status === 1 ? '#f5b7b7' : '#b5e6c3'};border-radius:4px;background:${item.status === 1 ? '#f5b7b7' : '#b5e6c3'};color:${item.status === 1 ? '#8a3a3a' : '#2d6a4f'};cursor:pointer;font-size:10px;font-weight:600;">
                    ${item.status === 1 ? '🔴 Ngừng' : '🟢 Kích hoạt'}
                </button>`;
        }

        tr.innerHTML = `
            <td><b>${item.productID}</b></td>
            <td>${item.productName}</td>
            <td><span class="badge blue">${item.category}</span></td>
            <td>${item.color || '—'}</td>
            <td>${item.unit}</td>
            <td>${item.location || '—'}</td>
            <td style="text-align:right;">${isAdmin ? '$' + Number(item.unitPrice || 0).toFixed(2) : '***'}</td>
            <td style="max-width:200px;word-wrap:break-word;font-size:12px;">${item.description || '—'}</td>
            <td><span class="badge" style="background:${statusColor}22;color:${statusColor};">${statusText}</span></td>
            <td style="font-size:11px;">${item.updatedDate || '—'}</td>
            <td style="font-size:11px;">${item.updatedBy || '—'}</td>
            <td>${actionsHtml}</td>`;
        tbody.appendChild(tr);
    });

    const actionsHeader = document.getElementById('productActionsHeader');
    if (isAdmin) {
        actionsHeader.style.display = 'table-cell';
        document.getElementById('btnAddProduct').style.display = 'inline-block';
    } else {
        actionsHeader.style.display = 'none';
        document.getElementById('btnAddProduct').style.display = 'none';
    }
}

function showAddProduct() {
    if (!currentUser || !currentUser.isAdmin) {
        alert('Bạn không có quyền thêm hàng hóa.');
        return;
    }
    openQuickAddProduct();
}

async function toggleProductStatus(productID, currentStatus) {
    if (!currentUser || !currentUser.isAdmin) {
        alert('Bạn không có quyền thực hiện.');
        return;
    }

    const newStatus = currentStatus === 1 ? 0 : 1;
    const actionText = newStatus === 0 ? 'ngừng sử dụng' : 'kích hoạt lại';
    if (!confirm(`Bạn có chắc muốn ${actionText} sản phẩm này?`)) return;

    try {
        const result = await chrome.webview.hostObjects.ProductService.ToggleProductStatus(productID, newStatus);
        if (result === 'success') {
            alert(`✅ Đã ${actionText} sản phẩm!`);
            loadProducts();
        } else if (result.startsWith('error:')) {
            alert('❌ ' + result.substring(6));
        } else {
            alert('❌ ' + result);
        }
    } catch (ex) {
        alert('❌ Lỗi: ' + ex.message);
    }
}

// ===== SỬA HÀNG HÓA =====
async function loadCategoriesForDropdown() {
    try {
        const data = await chrome.webview.hostObjects.ProductService.GetCategoriesForDropdown();
        const categories = JSON.parse(data);
        const select = document.getElementById('editCategoryID');
        select.innerHTML = '';
        categories.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.categoryID;
            opt.textContent = cat.categoryName + ' (' + cat.categoryID + ')';
            select.appendChild(opt);
        });
    } catch (ex) {
        console.error('Lỗi tải loại hàng:', ex);
    }
}

async function loadLocationsForDropdown() {
    try {
        const data = await chrome.webview.hostObjects.ProductService.GetLocationsForDropdown();
        const locations = JSON.parse(data);
        const select = document.getElementById('editLocationID');
        select.innerHTML = '<option value="">— Chọn vị trí —</option>';
        locations.forEach(loc => {
            const opt = document.createElement('option');
            opt.value = loc.locationID;
            opt.textContent = loc.locationID + ' - ' + loc.locationName;
            select.appendChild(opt);
        });
    } catch (ex) {
        console.error('Lỗi tải vị trí:', ex);
    }
}

async function openEditProduct(productID) {
    if (!currentUser || !currentUser.isAdmin) {
        alert('Bạn không có quyền sửa hàng hóa.');
        return;
    }

    await loadCategoriesForDropdown();
    await loadLocationsForDropdown();

    const product = productsList.find(p => p.productID === productID);
    if (!product) { alert('Không tìm thấy hàng hóa.'); return; }

    editingProductID = productID;
    document.getElementById('editProductID').value = product.productID;
    document.getElementById('editProductName').value = product.productName;
    document.getElementById('editUnit').value = product.unit;
    document.getElementById('editLocationID').value = product.locationID || '';

    // ⭐ Format USD cho đơn giá (readonly)
    document.getElementById('editUnitPrice').value = Number(product.unitPrice || 0).toFixed(2);

    document.getElementById('editDescription').value = product.description || '';
    document.getElementById('editCategoryID').value = product.categoryID || '';

    updateColorOptions();
    document.getElementById('editColor').value = product.color || '';

    document.getElementById('editProductError').style.display = 'none';
    document.getElementById('editProductModal').classList.add('show');
}

function closeEditProduct() {
    document.getElementById('editProductModal').classList.remove('show');
    editingProductID = null;
}

function updateColorOptions() {
    const categoryID = document.getElementById('editCategoryID').value;
    const colorSelect = document.getElementById('editColor');
    const currentColor = colorSelect.value;

    const colorMap = {
        'TN': ['Xanh dương và xanh lá', 'Tím','Vàng', 'Xám', '2 màu'],
        'PL': ['Xanh', 'Đen', 'Vàng']
    };

    const colors = colorMap[categoryID] || [];

    while (colorSelect.options.length > 1) colorSelect.remove(1);

    colors.forEach(color => {
        const opt = document.createElement('option');
        opt.value = color;
        opt.textContent = color;
        colorSelect.appendChild(opt);
    });

    if (colors.includes(currentColor)) colorSelect.value = currentColor;
    else colorSelect.value = '';
}

async function saveEditProduct() {
    const productName = document.getElementById('editProductName').value.trim();
    const categoryID = document.getElementById('editCategoryID').value;
    const color = document.getElementById('editColor').value;
    
    const unit = document.getElementById('editUnit').value;
    const locationID = document.getElementById('editLocationID').value;
    const description = document.getElementById('editDescription').value.trim();
    const errEl = document.getElementById('editProductError');

    if (!productName || !unit || !categoryID) {
        errEl.textContent = '❌ Vui lòng nhập đầy đủ thông tin bắt buộc!';
        errEl.style.display = 'block';
        return;
    }

    try {
        const result = await chrome.webview.hostObjects.ProductService.UpdateProduct(
            editingProductID, productName, categoryID, unit, locationID, color, description
        );
        if (result === 'success') {
            alert('✅ Cập nhật hàng hóa thành công!');
            closeEditProduct();
            stocktakeCache = null;
            await reloadAllTables();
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

// ===== THÊM HÀNG HÓA NHANH =====
function openQuickAddProduct() {
    document.getElementById('quickProductID').value = '';
    document.getElementById('quickProductName').value = '';

    // ⭐ Reset combobox ĐVT về giá trị rỗng
    document.getElementById('quickUnit').value = '';

    document.getElementById('quickColor').value = '';
    document.getElementById('quickLocationID').value = '';
    document.getElementById('quickAddProductError').style.display = 'none';

    document.getElementById('quickCategoryID').value = 'TN';

    loadQuickLocations();
    toggleQuickColor();

    document.getElementById('quickAddProductModal').classList.add('show');
}

function closeQuickAddProduct() {
    document.getElementById('quickAddProductModal').classList.remove('show');
}
function toggleQuickColor() {
    const category = document.getElementById('quickCategoryID').value;
    const colorSelect = document.getElementById('quickColor');

    // Map màu theo loại hàng
    const colorMap = {
        'TN': ['Xanh dương và xanh lá', 'Tím','Vàng', 'Xám', '2 màu'],
        'PL': ['Xanh', 'Đen', 'Vàng']
    };

    const colors = colorMap[category] || [];
    const allowColor = colors.length > 0;

    // Xóa tất cả option cũ (giữ lại option đầu tiên "— Không có —")
    while (colorSelect.options.length > 1) colorSelect.remove(1);

    // Thêm các màu tương ứng với loại hàng
    colors.forEach(color => {
        const opt = document.createElement('option');
        opt.value = color;
        opt.textContent = color;
        colorSelect.appendChild(opt);
    });

    if (allowColor) {
        colorSelect.disabled = false;
    } else {
        colorSelect.disabled = true;
        colorSelect.value = ''; // Reset về "— Không có —"
    }
}
async function loadQuickLocations() {
    try {
        const data = await chrome.webview.hostObjects.ReceiptService.GetLocationsForDropdown();
        const locations = JSON.parse(data);
        const select = document.getElementById('quickLocationID');
        select.innerHTML = '<option value="">— Chọn vị trí —</option>';
        locations.forEach(loc => {
            const opt = document.createElement('option');
            opt.value = loc.locationID;
            opt.textContent = loc.locationID + ' - ' + loc.locationName;
            select.appendChild(opt);
        });
    } catch (ex) {
        console.error('Lỗi tải vị trí:', ex);
    }
}

async function saveQuickAddProduct() {
    const productID = document.getElementById('quickProductID').value.trim();
    const productName = document.getElementById('quickProductName').value.trim();
    const categoryID = document.getElementById('quickCategoryID').value;

    // ⭐ Lấy giá trị từ select box thay vì input
    const unitSelect = document.getElementById('quickUnit');
    const unit = unitSelect.value;

    const color = document.getElementById('quickColor').value;
    const locationID = document.getElementById('quickLocationID').value;
    const errEl = document.getElementById('quickAddProductError');

    if (!productID) { errEl.textContent = '❌ Vui lòng nhập mã hàng!'; errEl.style.display = 'block'; return; }
    if (!productName) { errEl.textContent = '❌ Vui lòng nhập tên hàng!'; errEl.style.display = 'block'; return; }

    // ⭐ Bắt buộc phải chọn ĐVT từ combobox
    if (!unit) {
        errEl.textContent = '❌ Vui lòng chọn đơn vị tính từ danh sách!';
        errEl.style.display = 'block';
        return;
    }

    try {
        const result = await chrome.webview.hostObjects.ProductService.AddProductQuick(
            productID, productName, categoryID, unit, locationID, color
        );

        if (result === 'success') {
            alert('✅ Thêm hàng hóa thành công!');
            closeQuickAddProduct();

            await refreshProductDropdown();

            if (typeof loadProducts === 'function') {
                await loadProducts();
            }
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

async function refreshProductDropdown() {
    try {
        const productsData = await chrome.webview.hostObjects.ReceiptService.GetProductsForDropdown();
        const products = JSON.parse(productsData);
        productsDropdownList = products;

        const selects = document.querySelectorAll('.receipt-product');
        selects.forEach(select => {
            const currentValue = select.value;
            while (select.options.length > 0) select.remove(0);

            const defaultOpt = document.createElement('option');
            defaultOpt.value = '';
            defaultOpt.textContent = '— Chọn —';
            select.appendChild(defaultOpt);

            products.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p.productID;
                opt.textContent = p.productID + ' - ' + p.productName;
                opt.dataset.location = p.locationID || '';
                opt.dataset.name = p.productName || '';
                select.appendChild(opt);
            });

            if (currentValue && products.find(p => p.productID === currentValue)) {
                select.value = currentValue;
            } else {
                select.value = '';
            }

            updateReceiptRow(select);
        });
        console.log('✅ Đã refresh dropdown sản phẩm');
    } catch (ex) {
        console.error('Lỗi refresh dropdown:', ex);
    }
}