// ==========================================
// QUẢN LÝ XUẤT KHO
// ==========================================

let issueProducts = [];

async function showIssueForm() {
    document.getElementById('out-list').style.display = 'none';
    document.getElementById('out-form').style.display = 'block';
    document.getElementById('out-form').classList.add('on');

    // ⭐ Ẩn nút Tạo phiếu xuất
    document.getElementById('btnShowIssueForm').style.display = 'none';

    document.getElementById('issueDate').value = getLocalDateTimeString();
    document.getElementById('issueCreatedBy').value = currentUser?.fullName || 'Chưa đăng nhập';
    document.getElementById('issueFormError').style.display = 'none';

    await loadProductsWithStock();

    const tbody = document.getElementById('issueItemsBody');
    tbody.innerHTML = '';
    addIssueRow();
    updateIssueTotal();
}

function hideIssueForm() {
    document.getElementById('out-list').style.display = 'block';
    document.getElementById('out-form').style.display = 'none';
    document.getElementById('out-form').classList.remove('on');

    // ⭐ Hiện lại nút Tạo phiếu xuất
    document.getElementById('btnShowIssueForm').style.display = 'inline-block';

    clearIssueForm();
}

function clearIssueForm() {
    document.getElementById('issueDate').value = '';
    document.getElementById('receiverName').value = '';
    document.getElementById('issueNotes').value = '';
    document.getElementById('issueCreatedBy').value = currentUser?.fullName || 'Chưa đăng nhập';
    document.getElementById('issueFormError').style.display = 'none';

    const tbody = document.getElementById('issueItemsBody');
    tbody.innerHTML = '';
    document.getElementById('issueTotalDisplay').textContent = '$0.00';
}

async function loadProductsWithStock() {
    try {
        const data = await chrome.webview.hostObjects.IssueService.GetProductsWithStock();
        issueProducts = JSON.parse(data);
    } catch (ex) {
        console.error('Lỗi tải sản phẩm có tồn:', ex);
    }
}

async function addIssueRow() {
    const tbody = document.getElementById('issueItemsBody');
    const row = document.createElement('tr');

    let productsHtml = '<option value="">— Chọn —</option>';
    issueProducts.forEach(p => {
        productsHtml += `<option value="${p.productID}" data-stock="${p.totalStock}" data-location="${p.locationID}" data-name="${p.productName}" data-price="${p.unitPrice}">${p.productID} - ${p.productName}</option>`;
    });

    row.innerHTML = `
        <td><select class="issue-product" onchange="updateIssueRow(this)" style="width:100%;padding:4px;">${productsHtml}</select></td>
        <td class="issue-product-name" style="font-size:13px;">—</td>
        <td class="issue-product-stock" style="text-align:right;font-weight:600;">0</td>
        <td><input type="number" class="issue-qty" value="1" min="1" step="1" style="width:65px;padding:4px;text-align:right;" oninput="validateNonNegative(this); updateIssueRow(this)" onkeydown="return preventNegative(event)"></td>
        <td class="issue-product-price" style="text-align:right;font-weight:600;">$0.00</td>
        <td class="issue-product-total" style="text-align:right;font-weight:700;color:#0f766e;">$0.00</td>
        <td class="issue-location">—</td>
        <td><button class="btn btn-view" onclick="viewBatchesForRow(this)" style="padding:2px 8px;border:none;border-radius:4px;background:#b5d8d6;color:#2d3a5e;cursor:pointer;font-size:10px;">📦 Xem lô</button></td>
        <td><button class="red" style="padding:1px 6px;border:none;border-radius:3px;cursor:pointer;font-size:10px;" onclick="removeIssueRow(this)">✕</button></td>`;
    tbody.appendChild(row);

    const select = row.querySelector('.issue-product');
    if (select.value) updateIssueRow(select);
}

function removeIssueRow(btn) {
    const row = btn.closest('tr');
    if (document.getElementById('issueItemsBody').children.length > 1) {
        row.remove();
        updateIssueTotal();
    } else {
        alert('Phải có ít nhất một dòng hàng!');
    }
}

function updateIssueRow(element) {
    const row = element.closest('tr');
    const productSelect = row.querySelector('.issue-product');
    const qtyInput = row.querySelector('.issue-qty');
    const nameCell = row.querySelector('.issue-product-name');
    const stockCell = row.querySelector('.issue-product-stock');
    const locationCell = row.querySelector('.issue-location');
    const priceCell = row.querySelector('.issue-product-price');
    const totalCell = row.querySelector('.issue-product-total');

    if (productSelect.value) {
        const selectedOption = productSelect.options[productSelect.selectedIndex];
        const productName = selectedOption.dataset.name || '';
        const stock = parseInt(selectedOption.dataset.stock) || 0;
        const location = selectedOption.dataset.location || '';
        const unitPrice = parseFloat(selectedOption.dataset.price) || 0;

        nameCell.textContent = productName;
        stockCell.textContent = stock.toLocaleString();
        locationCell.textContent = location;
        priceCell.textContent = '$' + unitPrice.toFixed(2);

        const qty = parseInt(qtyInput.value) || 0;
        totalCell.textContent = '$' + (unitPrice * qty).toFixed(2);

        if (qty > stock) {
            qtyInput.style.borderColor = '#dc2626';
            qtyInput.style.backgroundColor = '#fef2f2';
            totalCell.style.color = '#dc2626';
        } else {
            qtyInput.style.borderColor = '';
            qtyInput.style.backgroundColor = '';
            totalCell.style.color = '#0f766e';
        }
    } else {
        nameCell.textContent = '—';
        stockCell.textContent = '0';
        locationCell.textContent = '—';
        priceCell.textContent = '$0.00';
        totalCell.textContent = '$0.00';
    }

    updateIssueTotal();
}

async function viewBatchesForRow(btn) {
    const row = btn.closest('tr');
    const productSelect = row.querySelector('.issue-product');
    const productID = productSelect.value;

    if (!productID) { alert('Vui lòng chọn sản phẩm!'); return; }

    try {
        const data = await chrome.webview.hostObjects.IssueService.GetBatchesByProduct(productID);
        const batches = JSON.parse(data);

        const selectedOption = productSelect.options[productSelect.selectedIndex];
        const sellPrice = parseFloat(selectedOption.dataset.price) || 0;

        if (!batches || batches.length === 0) {
            alert('Sản phẩm này hiện không có lô hàng nào!');
            return;
        }

        let html = `
            <div style="font-weight:600;margin-bottom:10px;font-size:14px;">
                📦 Lô hàng - ${productID}
                <span style="color:#0f766e;margin-left:12px;">💰 Giá xuất: $${sellPrice.toFixed(2)}</span>
            </div>
            <div style="overflow-x:auto;">
                <table style="width:100%;border-collapse:collapse;font-size:12px;">
                    <thead><tr style="background:#f1f5f9;">
                        <th style="border:1px solid #d1d5db;padding:6px 10px;">Mã lô</th>
                        <th style="border:1px solid #d1d5db;padding:6px 10px;">Vị trí</th>
                        <th style="border:1px solid #d1d5db;padding:6px 10px;text-align:right;">Còn lại</th>
                        <th style="border:1px solid #d1d5db;padding:6px 10px;text-align:right;">Giá nhập</th>
                        <th style="border:1px solid #d1d5db;padding:6px 10px;text-align:right;">Giá xuất</th>
                        <th style="border:1px solid #d1d5db;padding:6px 10px;">Ngày nhập</th>
                        <th style="border:1px solid #d1d5db;padding:6px 10px;">Phiếu nhập</th>
                    </tr></thead><tbody>`;

        batches.forEach(b => {
            html += `<tr>
                <td style="border:1px solid #d1d5db;padding:6px 10px;font-weight:600;color:#0f766e;">#${b.batchID}</td>
                <td style="border:1px solid #d1d5db;padding:6px 10px;">${b.locationName || b.locationID}</td>
                <td style="border:1px solid #d1d5db;padding:6px 10px;text-align:right;font-weight:600;color:#059669;">${b.remainingQuantity}</td>
                <td style="border:1px solid #d1d5db;padding:6px 10px;text-align:right;">$${Number(b.unitPrice || 0).toFixed(2)}</td>
                <td style="border:1px solid #d1d5db;padding:6px 10px;text-align:right;font-weight:600;color:#0f766e;">$${sellPrice.toFixed(2)}</td>
                <td style="border:1px solid #d1d5db;padding:6px 10px;font-size:11px;">${b.receivedDate}</td>
                <td style="border:1px solid #d1d5db;padding:6px 10px;"><span class="badge blue">${b.receiptID}</span></td>
            </tr>`;
        });

        html += `</tbody></table></div>`;
        showPopup('📦 Danh sách lô hàng', html);
    } catch (ex) {
        console.error('Lỗi tải lô hàng:', ex);
        alert('❌ Lỗi tải lô hàng: ' + ex.message);
    }
}

function updateIssueTotal() {
    const rows = document.querySelectorAll('#issueItemsBody tr');
    let totalAmount = 0;

    rows.forEach(row => {
        const totalCell = row.querySelector('.issue-product-total');
        if (totalCell) {
            const val = parseFloat(totalCell.textContent.replace(/[$,]/g, '')) || 0;
            totalAmount += val;
        }
    });

    document.getElementById('issueTotalDisplay').textContent = '$' + totalAmount.toFixed(2);
}

async function saveIssue() {
    const issueDate = document.getElementById('issueDate').value;
    const receiver = document.getElementById('receiverName').value.trim();
    const notes = document.getElementById('issueNotes').value.trim();
    const errEl = document.getElementById('issueFormError');

    if (!issueDate) {
        errEl.textContent = '❌ Vui lòng chọn ngày xuất!';
        errEl.style.display = 'block';
        return;
    }

    // ⭐ KIỂM TRA NGƯỜI NHẬN BẮT BUỘC
    if (!receiver) {
        errEl.textContent = '❌ Vui lòng nhập tên người nhận hàng!';
        errEl.style.display = 'block';
        document.getElementById('receiverName').focus(); // Đưa con trỏ về ô nhập
        return; // Dừng không cho lưu
    }

    const rows = document.querySelectorAll('#issueItemsBody tr');
    const items = [];
    let hasError = false;

    rows.forEach(row => {
        const productSelect = row.querySelector('.issue-product');
        const qtyInput = row.querySelector('.issue-qty');
        const locationCell = row.querySelector('.issue-location');

        const productID = productSelect.value;
        const quantity = parseInt(qtyInput.value) || 0;
        const locationID = locationCell.textContent !== '—' ? locationCell.textContent : '';

        if (!productID || quantity <= 0) { hasError = true; return; }

        const selectedOption = productSelect.options[productSelect.selectedIndex];
        const stock = parseInt(selectedOption.dataset.stock) || 0;
        if (quantity > stock) {
            hasError = true;
            errEl.textContent = `❌ Sản phẩm ${productID} không đủ tồn kho (Tồn: ${stock})`;
            errEl.style.display = 'block';
            return;
        }

        items.push({ productID, quantity, locationID, notes: '' });
    });

    if (hasError || items.length === 0) {
        if (!errEl.textContent) {
            errEl.textContent = '❌ Vui lòng nhập đầy đủ thông tin cho các dòng hàng!';
            errEl.style.display = 'block';
        }
        return;
    }

    try {
        const result = await chrome.webview.hostObjects.IssueService.CreateIssue(
            issueDate, receiver, notes, JSON.stringify(items)
        );

        if (result.startsWith('success:')) {
            alert(`✅ Đã tạo phiếu xuất ${result.substring(8)} thành công!`);
            hideIssueForm();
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

async function loadIssues() {
    // ⭐ Hiển thị hiệu ứng loading
    const panel = document.querySelector('#out-list');
    if (panel) {
        const overlay = document.createElement('div');
        overlay.className = 'loading-overlay';
        overlay.innerHTML = '<span class="spinner"></span> Đang tải...';
        panel.appendChild(overlay);
    }

    try {
        const data = await chrome.webview.hostObjects.IssueService.GetIssues();
        const issues = JSON.parse(data);
        renderIssueTable(issues);
    } catch (ex) {
        console.error('Lỗi tải phiếu xuất:', ex);
        alert('❌ Lỗi tải phiếu xuất: ' + ex.message);
    } finally {
        // ⭐ Xóa hiệu ứng loading sau khi xong
        if (panel) {
            const overlay = panel.querySelector('.loading-overlay');
            if (overlay) overlay.remove();
        }
    }
}

function renderIssueTable(issues) {
    window._issuesList = issues;
    const tbody = document.getElementById('issueTableBody');
    const countEl = document.getElementById('issueFilterCount');
    tbody.innerHTML = '';

    if (countEl) countEl.textContent = `📊 ${issues.length} phiếu`;

    if (!issues || issues.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#94a3b8;">Chưa có phiếu xuất</td></tr>';
        return;
    }

    const isAdmin = currentUser && currentUser.isAdmin;

    issues.forEach(r => {
        const tr = document.createElement('tr');
        let actionsHtml = '';

        if (isAdmin) {
            if (r.status === 0) {
                actionsHtml = `<div class="action-buttons">
                    <button onclick="approveIssue('${r.issueID}')" class="btn btn-approve">✅ Duyệt</button>
                    <button onclick="rejectIssue('${r.issueID}')" class="btn btn-reject">❌ Từ chối</button>
                    <button onclick="viewIssueDetail('${r.issueID}')" class="btn btn-view">📄 Xem</button>
                </div>`;
            } else if (r.status === 2) {
                actionsHtml = `<div class="action-buttons">
                    <span style="font-size:10px;color:#94a3b8;">Đã từ chối</span>
                    <button onclick="viewIssueDetail('${r.issueID}')" class="btn btn-view">📄 Xem</button>
                </div>`;
            } else if (r.status === 1) {
                actionsHtml = `<div class="action-buttons">
                    <span style="font-size:10px;color:#059669;">✅ Đã duyệt</span>
                    <button onclick="viewIssueDetail('${r.issueID}')" class="btn btn-view">📄 Xem</button>
                </div>`;
            }
        } else {
            actionsHtml = `<div class="action-buttons">
                <button onclick="viewIssueDetail('${r.issueID}')" class="btn btn-view">📄 Xem</button>
            </div>`;
        }

        const statusClass = r.status === 0 ? 'orange' : (r.status === 1 ? 'green' : 'red');

        tr.innerHTML = `
            <td><b>${r.issueID}</b></td>
            <td>${r.issueDate}</td>
            <td>${r.createdByName}</td>
            <td>${r.receiver || '—'}</td>
            <td style="text-align:right;">${r.itemCount}</td>
            <td style="text-align:right;font-weight:600;">$${Number(r.totalPrice || 0).toFixed(2)}</td>
            <td><span class="badge ${statusClass}">${r.statusText}</span></td>
            <td style="white-space:nowrap;">${actionsHtml}</td>`;
        tbody.appendChild(tr);
    });
}

async function approveIssue(issueID) {
    if (!currentUser || !currentUser.isAdmin) { alert('Bạn không có quyền thực hiện.'); return; }
    if (!confirm(`Bạn có chắc muốn duyệt phiếu xuất ${issueID}?`)) return;

    try {
        const result = await chrome.webview.hostObjects.IssueService.ApproveIssue(issueID);
        if (result === 'success') {
            alert('✅ Duyệt phiếu thành công!');
            stocktakeCache = null;

            // ⭐ Refresh sơ đồ kho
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

async function rejectIssue(issueID) {
    if (!currentUser || !currentUser.isAdmin) { alert('Bạn không có quyền thực hiện.'); return; }

    const reason = prompt(`Nhập lý do từ chối phiếu ${issueID}:`);
    if (reason === null) return;
    if (!reason.trim()) { alert('❌ Vui lòng nhập lý do từ chối!'); return; }

    try {
        const result = await chrome.webview.hostObjects.IssueService.RejectIssue(issueID, reason.trim());
        if (result === 'success') {
            alert('✅ Đã từ chối phiếu!');
            loadIssues();
        } else if (result.startsWith('error:')) {
            alert('❌ ' + result.substring(6));
        } else {
            alert('❌ ' + result);
        }
    } catch (ex) {
        alert('❌ Lỗi: ' + ex.message);
    }
}

async function viewIssueDetail(issueID) {
    try {
        const data = await chrome.webview.hostObjects.IssueService.GetIssueDetail(issueID);
        const items = JSON.parse(data);
        const issueInfo = (window._issuesList || []).find(r => r.issueID === issueID) || {};

        const title = document.getElementById('detailTitle');
        const content = document.getElementById('detailContent');

        title.textContent = `📄 Chi tiết phiếu xuất: ${issueID}`;

        const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

        let html = `
            <div class="receipt-info-wrapper">
                <div class="receipt-info-grid">
                    <div class="info-item"><span class="info-label">Mã phiếu:</span><span class="info-value">${issueID}</span></div>
                    <div class="info-item"><span class="info-label">Ngày xuất:</span><span class="info-value">${issueInfo.issueDate || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Người lập:</span><span class="info-value">${issueInfo.createdByName || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Người nhận:</span><span class="info-value">${issueInfo.receiver || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Trạng thái:</span><span class="info-value">${issueInfo.statusText || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Số mặt hàng:</span><span class="info-value">${items.length}</span></div>
                    <div class="info-item"><span class="info-label">Tổng tiền:</span><span class="info-value total-issue">$${totalAmount.toFixed(2)}</span></div>
                </div>
                <div class="receipt-actions">
                    <button onclick="exportIssueDetail('${issueID}')" class="btn-export">⬇ Xuất Excel</button>
                </div>
            </div>
            <table>
                <thead><tr>
                    <th>Mã</th><th>Tên hàng</th><th style="text-align:right;">Số lượng</th><th style="text-align:right;">Đơn giá</th><th style="text-align:right;">Thành tiền</th><th>Vị trí</th><th>Lô</th>
                </tr></thead><tbody>`;

        items.forEach(item => {
            html += `<tr>
                <td><b>${item.productID}</b></td>
                <td>${item.productName}</td>
                <td style="text-align:right;">${item.quantity}</td>
                <td style="text-align:right;">$${Number(item.unitPrice || 0).toFixed(2)}</td>
                <td style="text-align:right;font-weight:600;">$${(item.quantity * item.unitPrice).toFixed(2)}</td>
                <td>${item.locationName || item.locationID || '—'}</td>
                <td>${item.batchID ? `#${item.batchID}` : '—'}</td>
            </tr>`;
        });

        html += `</tbody></table>`;
        content.innerHTML = html;
        document.getElementById('detailOverlay').classList.add('show');

        window._currentIssueData = { issueID, info: issueInfo, items, totalAmount };
    } catch (ex) {
        alert('❌ Lỗi tải chi tiết: ' + ex.message);
    }
}

function exportIssueDetail(issueID) {
    const data = window._currentIssueData;
    if (!data) { alert('⚠️ Chưa có dữ liệu để xuất!'); return; }

    const info = data.info || {};
    const items = data.items || [];

    exportDeliveryNote({
        soPhieu: issueID,
        ngayGiao: info.issueDate || '',
        loaiPhieu: 'xuat',
        khachHang: {
            ten: info.receiver || ''   // receiver = tên công ty đối tác
        },
        items: items.map(item => ({
            maHang: item.productID,
            dienGiai: item.productName,
            soLuong: item.quantity,
            box: '',
            dvt: item.unit || 'Cái/Chiếc',
            donGia: Number(item.unitPrice || 0),
            thanhTien: item.quantity * item.unitPrice,
            ghiChu: item.batchID ? `Lô #${item.batchID}` : ''
        }))
    });
}

async function loadFilteredIssues() {
    const keyword = document.getElementById('searchIssue')?.value || '';
    const statusFilter = document.getElementById('issueStatusFilter')?.value || 'all';
    const fromDate = document.getElementById('issueFromDate')?.value || '';
    const toDate = document.getElementById('issueToDate')?.value || '';

    try {
        const data = await chrome.webview.hostObjects.IssueService.GetFilteredIssues(
            keyword, statusFilter, fromDate, toDate
        );
        const issues = JSON.parse(data);
        renderIssueTable(issues);
    } catch (ex) {
        console.error('Lỗi lọc phiếu xuất:', ex);
    }
}
// ===== TỰ ĐỘNG CẬP NHẬT SAU MỖI 10 GIÂY =====
setInterval(() => {
    const isOutPage = document.getElementById('out')?.classList.contains('on');
    // ⭐ Sửa: Kiểm tra form KHÔNG hiển thị
    const formEl = document.getElementById('out-form');
    const isFormHidden = !formEl || formEl.style.display !== 'block';

    if (isLoggedIn && isOutPage && isFormHidden) {
        loadIssues();
    }
}, 10000);