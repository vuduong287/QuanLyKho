// ==========================================
// QUẢN LÝ NHẬP KHO
// ==========================================

let receiptItems = [];

// ⭐ HÀM LẤY GIỜ ĐỊA PHƯƠNG CHUẨN (KHÔNG BỊ LỆCH UTC)
function getLocalDateTimeString() {
    const now = new Date();
    const tzOffset = now.getTimezoneOffset() * 60000;
    return (new Date(now - tzOffset)).toISOString().slice(0, 16);
}

async function loadReceipts() {
    // ⭐ Hiển thị hiệu ứng loading
    const panel = document.querySelector('#in-list');
    if (panel) {
        const overlay = document.createElement('div');
        overlay.className = 'loading-overlay';
        overlay.innerHTML = '<span class="spinner"></span> Đang tải...';
        panel.appendChild(overlay);
    }

    try {
        const data = await chrome.webview.hostObjects.ReceiptService.GetReceipts();
        const receipts = JSON.parse(data);
        renderReceiptTable(receipts);

        const countEl = document.getElementById('receiptFilterCount');
        if (countEl) countEl.textContent = `📊 ${receipts.length} phiếu`;
    } catch (ex) {
        console.error('Lỗi tải phiếu nhập:', ex);
        alert('❌ Lỗi tải phiếu nhập: ' + ex.message);
    } finally {
        // ⭐ Xóa hiệu ứng loading sau khi xong
        if (panel) {
            const overlay = panel.querySelector('.loading-overlay');
            if (overlay) overlay.remove();
        }
    }
}

function renderReceiptTable(receipts) {
    const tbody = document.getElementById('receiptTableBody');
    window._receiptsList = receipts;
    tbody.innerHTML = '';

    if (!receipts || receipts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#94a3b8;">Chưa có phiếu nhập</td></tr>';
        return;
    }

    const isAdmin = currentUser && currentUser.isAdmin;

    receipts.forEach(r => {
        const tr = document.createElement('tr');
        let actionsHtml = '';

        if (isAdmin) {
            if (r.status === 0) {
                actionsHtml = `<div class="action-buttons">
                    <button onclick="approveReceipt('${r.receiptID}')" class="btn btn-approve"> Duyệt</button>
                    <button onclick="rejectReceipt('${r.receiptID}')" class="btn btn-reject"> Từ chối</button>
                    <button onclick="viewReceiptDetail('${r.receiptID}')" class="btn btn-view">📄 Xem</button>
                </div>`;
            } else if (r.status === 2) {
                actionsHtml = `<div class="action-buttons">
                    <span class="status-text rejected"> Đã từ chối</span>
                    <button onclick="viewReceiptDetail('${r.receiptID}')" class="btn btn-view">📄 Xem</button>
                </div>`;
            } else if (r.status === 1) {
                actionsHtml = `<div class="action-buttons">
                    <span class="status-text approved"> Đã duyệt</span>
                    <button onclick="viewReceiptDetail('${r.receiptID}')" class="btn btn-view">📄 Xem</button>
                </div>`;
            }
        } else {
            actionsHtml = `<div class="action-buttons">
                <button onclick="viewReceiptDetail('${r.receiptID}')" class="btn btn-view">📄 Xem</button>
            </div>`;
        }

        const statusClass = r.status === 0 ? 'orange' : (r.status === 1 ? 'green' : 'red');

        tr.innerHTML = `
            <td><b>${r.receiptID}</b></td>
            <td>${r.receiptDate}</td>
            <td>${r.createdByName}</td>
            <td>${r.supplierName || '—'}</td>
            <td style="text-align:right;">${r.itemCount}</td>
            <td style="text-align:right;font-weight:600;">$${Number(r.totalPrice || 0).toFixed(4)}</td>
            <td><span class="badge ${statusClass}">${r.statusText}</span></td>
            <td style="white-space:nowrap; min-width: 160px;">${actionsHtml}</td>`;
        tbody.appendChild(tr);
    });
}

// ===== THÊM DÒNG HÀNG =====
async function loadProductsForDropdown() {
    try {
        const data = await chrome.webview.hostObjects.ReceiptService.GetProductsForDropdown();
        productsDropdownList = JSON.parse(data);
        return productsDropdownList;
    } catch (ex) {
        console.error('Lỗi tải sản phẩm:', ex);
        return [];
    }
}

async function addReceiptRow() {
    const tbody = document.getElementById('receiptItemsBody');
    const row = document.createElement('tr');

    if (productsDropdownList.length === 0) await loadProductsForDropdown();

    let productsHtml = '<option value="">— Chọn —</option>';
    let locationsHtml = '<option value="">— Chọn —</option>';

    productsDropdownList.forEach(p => {
        // ⭐ Thêm data-unit để lưu ĐVT
        productsHtml += `<option value="${p.productID}" data-location="${p.locationID}" data-unit="${p.unit || ''}">${p.productID}</option>`;
    });

    try {
        const locationsData = await chrome.webview.hostObjects.ReceiptService.GetLocationsForDropdown();
        const locations = JSON.parse(locationsData);
        locations.forEach(l => {
            locationsHtml += `<option value="${l.locationID}">${l.locationID}</option>`;
        });
    } catch (ex) {
        console.error('Lỗi tải vị trí:', ex);
    }

    row.innerHTML = `
        <td><select class="receipt-product" onchange="updateReceiptRow(this)" style="width:100%;padding:4px;">${productsHtml}</select></td>
        <td class="receipt-product-name">—</td>
        <td class="receipt-unit" style="text-align:center;">—</td> <!-- ⭐ Cột ĐVT -->
        <td><input type="number" class="receipt-qty" value="1" min="0" step="1" style="width:70px;padding:4px;" oninput="validateNonNegative(this); updateReceiptRow(this)" onkeydown="return preventNegative(event)"></td>
        <td><input type="number" class="receipt-price" value="0.0000" min="0" step="0.0001" placeholder="0.0000"
            style="width:100px;padding:4px;" 
            oninput="validateNonNegative(this); updateReceiptRow(this)" 
            onkeydown="return preventNegative(event)"></td>
        <td class="receipt-total" style="text-align:right;font-weight:600;">$0.00</td>
        <td><input class="receipt-department" placeholder="Bộ phận" style="width:90px;padding:4px;"></td>
        <td><select class="receipt-location" style="width:100%;padding:4px;">${locationsHtml}</select></td>
        <td><button class="red" style="padding:1px 6px;border:none;border-radius:3px;cursor:pointer;font-size:10px;" onclick="removeReceiptRow(this)">✕</button></td>`;
    tbody.appendChild(row);

    const select = row.querySelector('.receipt-product');
    if (select.value) updateReceiptRow(select);
    updateReceiptTotal();
}

async function updateReceiptRow(element) {
    const row = element.closest('tr');
    const productSelect = row.querySelector('.receipt-product');
    const qtyInput = row.querySelector('.receipt-qty');
    const priceInput = row.querySelector('.receipt-price');
    const totalCell = row.querySelector('.receipt-total');
    const nameCell = row.querySelector('.receipt-product-name');
    const unitCell = row.querySelector('.receipt-unit'); // ⭐ Lấy thẻ ĐVT
    const locationSelect = row.querySelector('.receipt-location');

    if (productSelect.value) {
        const selectedOption = productSelect.options[productSelect.selectedIndex];
        const found = productsDropdownList.find(p => p.productID === productSelect.value);

        nameCell.textContent = found ? found.productName : '—';
        unitCell.textContent = selectedOption.dataset.unit || '—'; // ⭐ Gán ĐVT

        if (found && found.locationID) {
            locationSelect.value = found.locationID;
            locationSelect.disabled = true;
            locationSelect.title = `Vị trí đã được gán: ${found.locationID}`;
            locationSelect.style.backgroundColor = '#f0f0f0';
            locationSelect.style.color = '#4a5a7a';
        } else {
            locationSelect.disabled = false;
            locationSelect.style.backgroundColor = '';
            locationSelect.style.color = '';
            if (!locationSelect.value) locationSelect.value = '';
        }
    } else {
        nameCell.textContent = '—';
        unitCell.textContent = '—'; // ⭐ Reset ĐVT
        locationSelect.disabled = false;
        locationSelect.style.backgroundColor = '';
        locationSelect.style.color = '';
        locationSelect.value = '';
    }

    const qty = parseFloat(qtyInput.value) || 0;
    const price = parseFloat(priceInput.value) || 0;
    totalCell.textContent = '$' + (qty * price).toFixed(4);
    updateReceiptTotal();
}

function removeReceiptRow(btn) {
    const row = btn.closest('tr');
    if (document.getElementById('receiptItemsBody').children.length > 1) {
        row.remove();
        updateReceiptTotal();
    } else {
        alert('Phải có ít nhất một dòng hàng!');
    }
}

function updateReceiptTotal() {
    const rows = document.querySelectorAll('#receiptItemsBody tr');
    let total = 0;
    rows.forEach(row => {
        const totalCell = row.querySelector('.receipt-total');
        if (totalCell) {
            const val = parseFloat(totalCell.textContent.replace(/[$,]/g, '')) || 0;
            total += val;
        }
    });
    document.getElementById('receiptTotalDisplay').textContent = '$' + total.toFixed(4);
}

// ===== LƯU PHIẾU NHẬP =====
async function saveReceipt() {
    const receiptDate = document.getElementById('receiptDate').value;
    let supplierName = document.getElementById('supplierName').value.trim(); // ⭐ Đổi thành let để có thể gán lại
    const notes = document.getElementById('receiptNotes').value.trim();
    const errEl = document.getElementById('receiptFormError');

    if (!receiptDate) {
        errEl.textContent = '❌ Vui lòng chọn ngày nhập!';
        errEl.style.display = 'block';
        return;
    }

    // ⭐ KIỂM TRA NHÀ CUNG CẤP
    if (!supplierName) {
        const confirmDefault = confirm("Bạn chưa nhập Nhà cung cấp.\n\nNhà cung cấp sẽ được đặt mặc định là 'Công ty Muro'.\nBạn có muốn tiếp tục lưu phiếu không?");

        if (!confirmDefault) {
            // Nếu người dùng chọn Cancel -> Đưa con trỏ chuột về ô nhập và dừng lưu
            document.getElementById('supplierName').focus();
            return;
        } else {
            // Nếu người dùng chọn OK -> Gán tên mặc định
            supplierName = 'Công ty Muro';
        }
    }

    const rows = document.querySelectorAll('#receiptItemsBody tr');
    const items = [];
    let hasError = false;

    rows.forEach(row => {
        const productSelect = row.querySelector('.receipt-product');
        const qtyInput = row.querySelector('.receipt-qty');
        const priceInput = row.querySelector('.receipt-price');
        const departmentInput = row.querySelector('.receipt-department');
        const locationSelect = row.querySelector('.receipt-location');

        const productID = productSelect.value;
        const quantity = parseInt(qtyInput.value) || 0;
        const unitPrice = parseFloat(priceInput.value) || 0;

        if (!productID || quantity <= 0) { hasError = true; return; }

        items.push({
            productID, quantity, unitPrice,
            department: departmentInput.value.trim(),
            locationID: locationSelect.value,
            description: ''
        });
    });

    if (hasError || items.length === 0) {
        errEl.textContent = '❌ Vui lòng nhập đầy đủ thông tin cho các dòng hàng!';
        errEl.style.display = 'block';
        return;
    }

    try {
        // ⭐ Truyền supplierName (đã được xử lý) xuống C#
        const result = await chrome.webview.hostObjects.ReceiptService.CreateReceipt(
            receiptDate, supplierName, notes, JSON.stringify(items)
        );

        if (result.startsWith('success:')) {
            alert(`✅ Đã tạo phiếu nhập ${result.substring(8)} thành công!`);
            clearInForm();
            hideForm('in');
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

// ===== DUYỆT / TỪ CHỐI PHIẾU NHẬP =====
async function approveReceipt(receiptID) {
    if (!currentUser || !currentUser.isAdmin) { alert('Bạn không có quyền thực hiện.'); return; }
    if (!confirm(`Bạn có chắc muốn duyệt phiếu ${receiptID}?`)) return;

    try {
        const result = await chrome.webview.hostObjects.ReceiptService.ApproveReceipt(receiptID);
        if (result === 'success') {
            alert('✅ Duyệt phiếu thành công!');
            stocktakeCache = null;

            if (typeof refreshWarehouseMap === 'function') {
                await refreshWarehouseMap();
            }

            await reloadAllTables();
        } else if (result.startsWith('error:')) {
            alert('❌ ' + result.substring(6));
        } else {
            alert('❌ ' + result);
        }
    } catch (ex) {
        alert('❌ Lỗi: ' + ex.message);
    }
}

async function rejectReceipt(receiptID) {
    if (!currentUser || !currentUser.isAdmin) { alert('Bạn không có quyền thực hiện.'); return; }

    const reason = prompt(`Nhập lý do từ chối phiếu ${receiptID}:`);
    if (reason === null) return;
    if (!reason.trim()) { alert('❌ Vui lòng nhập lý do từ chối!'); return; }

    try {
        const result = await chrome.webview.hostObjects.ReceiptService.RejectReceipt(receiptID, reason.trim());
        if (result === 'success') {
            alert('✅ Đã từ chối phiếu!');
            loadReceipts();
        } else if (result.startsWith('error:')) {
            alert('❌ ' + result.substring(6));
        } else {
            alert('❌ ' + result);
        }
    } catch (ex) {
        alert('❌ Lỗi: ' + ex.message);
    }
}

// ===== XEM CHI TIẾT PHIẾU NHẬP =====
async function viewReceiptDetail(receiptID) {
    try {
        const data = await chrome.webview.hostObjects.ReceiptService.GetReceiptDetail(receiptID);
        const items = JSON.parse(data);
        const receiptInfo = (window._receiptsList || []).find(r => r.receiptID === receiptID) || {};

        const title = document.getElementById('detailTitle');
        const content = document.getElementById('detailContent');

        title.textContent = `📄 Chi tiết phiếu nhập: ${receiptID}`;

        const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

        let html = `
            <div class="receipt-info-wrapper">
                <div class="receipt-info-grid">
                    <div class="info-item"><span class="info-label">Mã phiếu:</span><span class="info-value">${receiptID}</span></div>
                    <div class="info-item"><span class="info-label">Ngày nhập:</span><span class="info-value">${receiptInfo.receiptDate || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Người lập:</span><span class="info-value">${receiptInfo.createdByName || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Nhà cung cấp:</span><span class="info-value">${receiptInfo.supplierName || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Trạng thái:</span><span class="info-value">${receiptInfo.statusText || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Số mặt hàng:</span><span class="info-value">${items.length}</span></div>
                    <div class="info-item"><span class="info-label">Tổng tiền:</span><span class="info-value total">$${totalAmount.toFixed(4)}</span></div>
                </div>
                <div class="receipt-actions">
                    <button onclick="exportReceiptDetail('${receiptID}')" class="btn-export">⬇ Xuất Excel</button>
                </div>
            </div>
            <table>
                <thead><tr>
                    <th>Mã</th><th>Tên hàng</th><th style="text-align:center;">ĐVT</th><th style="text-align:right;">Số lượng</th><th style="text-align:right;">Đơn giá</th><th style="text-align:right;">Thành tiền</th><th>Bộ phận</th><th>Vị trí</th>
                </tr></thead><tbody>`;

        items.forEach(item => {
            html += `<tr>
                <td><b>${item.productID}</b></td>
                <td>${item.productName}</td>
                <td style="text-align:center;">${item.unit || '—'}</td> <!-- ⭐ Cột ĐVT -->
                <td style="text-align:right;">${item.quantity}</td>
                <td style="text-align:right;">$${Number(item.unitPrice || 0).toFixed(4)}</td>
                <td style="text-align:right;font-weight:600;">$${(item.quantity * item.unitPrice).toFixed(4)}</td>
                <td>${item.department || '—'}</td>
                <td>${item.locationName || item.locationID || '—'}</td>
            </tr>`;
        });

        html += `</tbody></table>`;
        content.innerHTML = html;
        document.getElementById('detailOverlay').classList.add('show');

        window._currentReceiptData = {
            receiptID, info: receiptInfo, items, totalAmount
        };
    } catch (ex) {
        alert('❌ Lỗi tải chi tiết: ' + ex.message);
    }
}

function exportReceiptDetail(receiptID) {
    const data = window._currentReceiptData;
    if (!data) { alert('⚠️ Chưa có dữ liệu để xuất!'); return; }

    const info = data.info || {};
    const items = data.items || [];

    exportDeliveryNote({
        soPhieu: receiptID,
        ngayGiao: info.receiptDate || '',
        loaiPhieu: 'nhap',
        khachHang: {
            ten: info.supplierName || ''
        },
        items: items.map(item => ({
            maHang: item.productID,
            dienGiai: item.productName,
            soLuong: item.quantity,
            box: '',
            dvt: item.unit || 'Cái/Chiếc', // ⭐ Lấy ĐVT thực tế
            donGia: Number(item.unitPrice || 0),
            thanhTien: item.quantity * item.unitPrice,
            ghiChu: ''
        }))
    });
}

// ===== LỌC PHIẾU NHẬP =====
async function loadFilteredReceipts() {
    const keyword = document.getElementById('searchReceipt')?.value || '';
    const statusFilter = document.getElementById('receiptStatusFilter')?.value || 'all';
    const fromDate = document.getElementById('receiptFromDate')?.value || '';
    const toDate = document.getElementById('receiptToDate')?.value || '';

    try {
        const data = await chrome.webview.hostObjects.ReceiptService.GetFilteredReceipts(
            keyword, statusFilter, fromDate, toDate
        );
        const receipts = JSON.parse(data);
        renderReceiptTable(receipts);

        const countEl = document.getElementById('receiptFilterCount');
        if (countEl) countEl.textContent = `📊 ${receipts.length} phiếu`;
    } catch (ex) {
        console.error('Lỗi tải phiếu nhập:', ex);
        alert('❌ Lỗi tải phiếu nhập: ' + ex.message);
    }
}

async function searchReceipts() {
    const keyword = document.getElementById('searchReceipt')?.value || '';

    if (!keyword || keyword.length < 2) { loadFilteredReceipts(); return; }

    try {
        const data = await chrome.webview.hostObjects.ReceiptService.SearchReceipts(keyword);
        const receipts = JSON.parse(data);
        renderReceiptTable(receipts);

        const countEl = document.getElementById('receiptFilterCount');
        if (countEl) countEl.textContent = `📊 Tìm thấy ${receipts.length} phiếu`;
    } catch (ex) {
        console.error('Lỗi tìm kiếm:', ex);
        alert('❌ Lỗi tìm kiếm: ' + ex.message);
    }
}

// ===== CLEAR FORM NHẬP KHO =====
function clearInForm() {
    document.getElementById('receiptDate').value = '';
    document.getElementById('supplierName').value = '';
    document.getElementById('receiptNotes').value = '';
    document.getElementById('receiptFormError').style.display = 'none';

    const tbody = document.getElementById('receiptItemsBody');
    if (tbody) tbody.innerHTML = '';

    document.getElementById('receiptTotalDisplay').textContent = '$0.00';
    receiptItems = [];
}
// ===== TỰ ĐỘNG CẬP NHẬT SAU MỖI 10 GIÂY =====
setInterval(() => {
    const isInPage = document.getElementById('in')?.classList.contains('on');
    // ⭐ Sửa: Kiểm tra form KHÔNG hiển thị (thay vì === 'none')
    const formEl = document.getElementById('in-form');
    const isFormHidden = !formEl || formEl.style.display !== 'block';

    if (isLoggedIn && isInPage && isFormHidden) {
        loadReceipts();
    }
}, 10000);