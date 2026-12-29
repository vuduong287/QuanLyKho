// ==========================================
// QUẢN LÝ KIỂM KÊ
// ==========================================

let stocktakeProducts = [];

async function showStocktakeForm() {
    document.getElementById('check-list').style.display = 'none';
    document.getElementById('check-form').style.display = 'block';
    document.getElementById('check-form').classList.add('on');

    // ⭐ Ẩn nút Tạo phiếu kiểm kê
    document.getElementById('btnShowStocktakeForm').style.display = 'none';

    const now = new Date();
    document.getElementById('stocktakeDate').value = now.toISOString().slice(0, 10);
    document.getElementById('stocktakeCreatedBy').value = currentUser?.fullName || 'Chưa đăng nhập';
    document.getElementById('stocktakeFormError').style.display = 'none';
    document.getElementById('scopeType').value = '3';
    document.getElementById('stocktakeItemsBody').innerHTML = '';
    document.getElementById('stocktakeItemCount').textContent = 'Tổng: 0 mặt hàng';

    await onScopeChange();
}

function hideStocktakeForm() {
    document.getElementById('check-list').style.display = 'block';
    document.getElementById('check-form').style.display = 'none';
    document.getElementById('check-form').classList.remove('on');

    // ⭐ Hiện lại nút Tạo phiếu kiểm kê
    document.getElementById('btnShowStocktakeForm').style.display = 'inline-block';

    clearStocktakeForm();
    scopeCache = { locations: null, categories: null, products: null };
}

function clearStocktakeForm() {
    document.getElementById('stocktakeDate').value = '';
    document.getElementById('stocktakeNotes').value = '';
    document.getElementById('stocktakeItemsBody').innerHTML = '';
    document.getElementById('stocktakeFormError').style.display = 'none';
    document.getElementById('stocktakeItemCount').textContent = 'Tổng: 0 mặt hàng';
}

async function onScopeChange() {
    const scopeType = parseInt(document.getElementById('scopeType').value);
    const container = document.getElementById('scopeCheckboxes');

    if (scopeType === 3) {
        container.innerHTML = '<span style="font-size:12px;color:#64748b;">🌍 Toàn bộ kho (không cần chọn)</span>';
        return;
    }

    if (scopeType === 1) {
        try {
            if (!scopeCache.locations) {
                const data = await chrome.webview.hostObjects.StocktakeService.GetLocationsForScope();
                scopeCache.locations = JSON.parse(data);
            }
            const locations = scopeCache.locations;

            let html = `
                <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:4px;">
                    <label style="font-size:11px;font-weight:600;color:#475569;">
                        <input type="checkbox" onchange="toggleAllScope(this, 'scope-location')"> Chọn tất cả
                    </label>
                    <span id="scopeCount" style="font-size:11px;color:#64748b;">0 vị trí</span>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;width:100%;">`;

            locations.forEach(loc => {
                html += `<label style="font-size:12px;display:flex;align-items:center;gap:4px;padding:4px 8px;background:white;border:1px solid #e2e8f0;border-radius:4px;cursor:pointer;">
                    <input type="checkbox" class="scope-location" value="${loc.locationID}" onchange="updateScopeCount('scope-location')"> 
                    ${loc.locationID} - ${loc.locationName}
                </label>`;
            });

            html += '</div>';
            container.innerHTML = html;
        } catch (ex) {
            console.error('Lỗi tải vị trí:', ex);
            container.innerHTML = '<span style="font-size:12px;color:#dc2626;">Lỗi tải danh sách vị trí</span>';
        }
    } else if (scopeType === 2) {
        try {
            if (!scopeCache.categories) {
                const data = await chrome.webview.hostObjects.StocktakeService.GetCategoriesForScope();
                scopeCache.categories = JSON.parse(data);
            }
            const categories = scopeCache.categories;

            let html = `
                <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:4px;">
                    <label style="font-size:11px;font-weight:600;color:#475569;">
                        <input type="checkbox" onchange="toggleAllScope(this, 'scope-category')"> Chọn tất cả
                    </label>
                    <span id="scopeCount" style="font-size:11px;color:#64748b;">0 loại hàng</span>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;width:100%;">`;

            categories.forEach(cat => {
                html += `<label style="font-size:12px;display:flex;align-items:center;gap:4px;padding:4px 8px;background:white;border:1px solid #e2e8f0;border-radius:4px;cursor:pointer;">
                    <input type="checkbox" class="scope-category" value="${cat.categoryID}" onchange="updateScopeCount('scope-category')"> 
                    ${cat.categoryName}
                </label>`;
            });

            html += '</div>';
            container.innerHTML = html;
        } catch (ex) {
            console.error('Lỗi tải loại hàng:', ex);
            container.innerHTML = '<span style="font-size:12px;color:#dc2626;">Lỗi tải danh sách loại hàng</span>';
        }
    } else if (scopeType === 4) {
        try {
            if (!scopeCache.products) {
                const data = await chrome.webview.hostObjects.StocktakeService.GetAllProductsForScope();
                scopeCache.products = JSON.parse(data);
            }
            const products = scopeCache.products;

            let html = `
                <div style="display:flex;justify-content:space-between;width:100%;margin-bottom:4px;">
                    <label style="font-size:11px;font-weight:600;color:#475569;">
                        <input type="checkbox" onchange="toggleAllScope(this, 'scope-product')"> Chọn tất cả
                    </label>
                    <span id="scopeCount" style="font-size:11px;color:#64748b;">0 mã hàng</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;width:100%;">`;

            products.forEach(p => {
                html += `<label style="font-size:12px;display:flex;align-items:center;gap:4px;padding:4px 10px;background:white;border:1px solid #e2e8f0;border-radius:4px;cursor:pointer;">
                    <input type="checkbox" class="scope-product" value="${p.productID}" onchange="updateScopeCount('scope-product')"> 
                    <b style="color:#0f766e;">${p.productID}</b> - ${p.productName}
                </label>`;
            });

            html += '</div>';
            container.innerHTML = html;
        } catch (ex) {
            console.error('Lỗi tải mã hàng:', ex);
            container.innerHTML = '<span style="font-size:12px;color:#dc2626;">Lỗi tải danh sách mã hàng</span>';
        }
    }
}

function toggleAllScope(checkbox, className) {
    const items = document.querySelectorAll('.' + className);
    items.forEach(item => item.checked = checkbox.checked);
    updateScopeCount(className);
}

function updateScopeCount(className) {
    const checked = document.querySelectorAll('.' + className + ':checked').length;
    const total = document.querySelectorAll('.' + className).length;
    const countEl = document.getElementById('scopeCount');
    if (countEl) {
        const label = className === 'scope-location' ? 'vị trí' : 'loại hàng';
        countEl.textContent = `Đã chọn: ${checked}/${total} ${label}`;
    }
}

async function loadProductsForStocktake() {
    const scopeType = parseInt(document.getElementById('scopeType').value);
    let scopeValues = [];

    if (scopeType === 1) {
        document.querySelectorAll('.scope-location:checked').forEach(cb => scopeValues.push(cb.value));
        if (scopeValues.length === 0) { alert('⚠️ Vui lòng chọn ít nhất một vị trí!'); return; }
    } else if (scopeType === 2) {
        document.querySelectorAll('.scope-category:checked').forEach(cb => scopeValues.push(cb.value));
        if (scopeValues.length === 0) { alert('⚠️ Vui lòng chọn ít nhất một loại hàng!'); return; }
    } else if (scopeType === 4) {
        document.querySelectorAll('.scope-product:checked').forEach(cb => scopeValues.push(cb.value));
        if (scopeValues.length === 0) { alert('⚠️ Vui lòng chọn ít nhất một mã hàng!'); return; }
    }

    try {
        console.log('🔄 Đang tải hàng cần kiểm kê với scope:', scopeType, scopeValues);

        const data = await chrome.webview.hostObjects.StocktakeService.GetProductsForStocktake(
            scopeType, JSON.stringify(scopeValues)
        );

        if (data.startsWith('error:')) { alert('❌ ' + data.substring(6)); return; }

        stocktakeProducts = JSON.parse(data);

        if (stocktakeProducts.length === 0) {
            document.getElementById('stocktakeItemsBody').innerHTML =
                '<tr><td colspan="7" style="text-align:center;color:#94a3b8;padding:20px;">📭 Không có hàng hóa nào trong phạm vi đã chọn</td></tr>';
            document.getElementById('stocktakeItemCount').textContent = 'Tổng: 0 mặt hàng';
            return;
        }

        renderStocktakeItems(stocktakeProducts);
    } catch (ex) {
        console.error('Lỗi tải danh sách hàng:', ex);
        alert('❌ Lỗi tải danh sách hàng: ' + ex.message);
    }
}

function renderStocktakeItems(products) {
    const tbody = document.getElementById('stocktakeItemsBody');
    tbody.innerHTML = '';

    if (!products || products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#94a3b8;padding:20px;">Không có hàng hóa nào trong phạm vi đã chọn</td></tr>';
        document.getElementById('stocktakeItemCount').textContent = 'Tổng: 0 mặt hàng';
        return;
    }

    products.forEach(p => {
        const tr = document.createElement('tr');
        tr.dataset.productId = p.productID;
        tr.dataset.systemQty = p.systemQuantity;
        tr.dataset.locationId = p.locationID;

        tr.innerHTML = `
            <td><b>${p.productID}</b></td>
            <td>${p.productName}</td>
            <td>${p.unit}</td>
            <td>${p.locationName || '—'}</td>
            <td style="text-align:right;font-weight:600;">${p.systemQuantity.toLocaleString()}</td>
            <td style="text-align:right;color:#94a3b8;">—</td>
            <td style="text-align:right;color:#94a3b8;">—</td>`;
        tbody.appendChild(tr);
    });

    document.getElementById('stocktakeItemCount').textContent = `Tổng: ${products.length} mặt hàng`;
}

async function saveStocktake() {
    const stocktakeDate = document.getElementById('stocktakeDate').value;
    const scopeType = parseInt(document.getElementById('scopeType').value);
    const notes = document.getElementById('stocktakeNotes').value.trim();
    const errEl = document.getElementById('stocktakeFormError');

    if (!stocktakeDate) {
        errEl.textContent = '❌ Vui lòng chọn ngày kiểm kê!';
        errEl.style.display = 'block';
        return;
    }

    const rows = document.querySelectorAll('#stocktakeItemsBody tr');
    if (rows.length === 0 || rows[0].querySelector('td[colspan]')) {
        errEl.textContent = '❌ Vui lòng tải danh sách hàng cần kiểm kê!';
        errEl.style.display = 'block';
        return;
    }

    let scopeValues = [];
    if (scopeType === 1) document.querySelectorAll('.scope-location:checked').forEach(cb => scopeValues.push(cb.value));
    else if (scopeType === 2) document.querySelectorAll('.scope-category:checked').forEach(cb => scopeValues.push(cb.value));
    else if (scopeType === 4) document.querySelectorAll('.scope-product:checked').forEach(cb => scopeValues.push(cb.value));

    const items = [];
    rows.forEach(row => {
        items.push({
            productID: row.dataset.productId,
            locationID: row.dataset.locationId || '',
            systemQuantity: parseInt(row.dataset.systemQty) || 0,
            actualQuantity: null,
            notes: ''
        });
    });

    try {
        const result = await chrome.webview.hostObjects.StocktakeService.CreateStocktake(
            stocktakeDate, scopeType, JSON.stringify(scopeValues), notes, JSON.stringify(items)
        );

        if (result.startsWith('success:')) {
            alert(`✅ Đã tạo phiếu kiểm kê ${result.substring(8)} thành công!\nTrạng thái: Chưa kiểm đếm`);
            hideStocktakeForm();
            stocktakeCache = null;
            scopeCache = { locations: null, categories: null, products: null };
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

async function loadStocktakes() {
    try {
        console.log('🔄 Đang tải danh sách phiếu kiểm kê...');
        const data = await chrome.webview.hostObjects.StocktakeService.GetStocktakes();
        stocktakeCache = JSON.parse(data);
        console.log('📋 Số phiếu kiểm kê:', stocktakeCache.length);
        renderStocktakeTable(stocktakeCache);
    } catch (ex) {
        console.error('❌ Lỗi tải phiếu kiểm kê:', ex);
        alert('❌ Lỗi tải phiếu kiểm kê: ' + ex.message);
    }
}

async function loadFilteredStocktakes() {
    const keyword = document.getElementById('searchStocktake')?.value.trim().toLowerCase() || '';
    const statusFilter = document.getElementById('stocktakeStatusFilter')?.value || 'all';

    if (!stocktakeCache) { await loadStocktakes(); return; }

    let stocktakes = stocktakeCache;

    if (statusFilter !== 'all') {
        const statusValue = parseInt(statusFilter);
        stocktakes = stocktakes.filter(s => s.status === statusValue);
    }

    if (keyword) {
        stocktakes = stocktakes.filter(s =>
            s.stocktakeID.toLowerCase().includes(keyword) ||
            (s.createdByName && s.createdByName.toLowerCase().includes(keyword)) ||
            (s.notes && s.notes.toLowerCase().includes(keyword))
        );
    }

    renderStocktakeTable(stocktakes);
}

function renderStocktakeTable(stocktakes) {
    const tbody = document.getElementById('stocktakeTableBody');
    const countEl = document.getElementById('stocktakeCount');

    if (countEl) countEl.textContent = `📊 ${stocktakes.length} phiếu`;

    const fragment = document.createDocumentFragment();

    if (!stocktakes || stocktakes.length === 0) {
        const tr = document.createElement('tr');
        tr.innerHTML = '<td colspan="8" style="text-align:center;color:#94a3b8;padding:20px;">Chưa có phiếu kiểm kê</td>';
        fragment.appendChild(tr);
    } else {
        const isAdmin = currentUser && currentUser.isAdmin;

        stocktakes.forEach(s => {
            const tr = document.createElement('tr');
            let actionsHtml = '';

            if (s.status === 0) {
                if (isAdmin) {
                    actionsHtml = `<div class="action-buttons">
                        <button onclick="openCountStocktake('${s.stocktakeID}')" class="btn btn-view">📝 Đếm</button>
                        <button onclick="cancelStocktake('${s.stocktakeID}')" class="btn btn-reject">🗑️ Hủy</button>
                        <button onclick="viewStocktakeDetail('${s.stocktakeID}')" class="btn btn-view">📄 Xem</button>
                    </div>`;
                } else {
                    actionsHtml = `<div class="action-buttons">
                        <button onclick="openCountStocktake('${s.stocktakeID}')" class="btn btn-view">📝 Đếm</button>
                        <button onclick="viewStocktakeDetail('${s.stocktakeID}')" class="btn btn-view">📄 Xem</button>
                    </div>`;
                }
            } else if (s.status === 1) {
                if (isAdmin) {
                    actionsHtml = `<div class="action-buttons">
                        <button onclick="confirmStocktake('${s.stocktakeID}')" class="btn btn-approve">✅ Xác nhận</button>
                        <button onclick="cancelStocktake('${s.stocktakeID}')" class="btn btn-reject">🗑️ Hủy</button>
                        <button onclick="viewStocktakeDetail('${s.stocktakeID}')" class="btn btn-view">📄 Xem</button>
                    </div>`;
                } else {
                    actionsHtml = `<div class="action-buttons">
                        <button onclick="openCountStocktake('${s.stocktakeID}')" class="btn btn-view">📝 Sửa</button>
                        <button onclick="viewStocktakeDetail('${s.stocktakeID}')" class="btn btn-view">📄 Xem</button>
                    </div>`;
                }
            } else if (s.status === 2) {
                actionsHtml = `<div class="action-buttons">
                    <span style="font-size:10px;color:#059669;">✅ Đã xác nhận</span>
                    <button onclick="viewStocktakeDetail('${s.stocktakeID}')" class="btn btn-view">📄 Xem</button>
                </div>`;
            } else if (s.status === 3) {
                actionsHtml = `<div class="action-buttons">
                    <span style="font-size:10px;color:#94a3b8;">Đã hủy</span>
                    <button onclick="viewStocktakeDetail('${s.stocktakeID}')" class="btn btn-view">📄 Xem</button>
                </div>`;
            }

            const statusClass = s.status === 0 ? 'blue' : (s.status === 1 ? 'orange' : (s.status === 2 ? 'green' : 'red'));
            const diffColor = s.diffCount > 0 ? '#dc2626' : '#059669';

            tr.innerHTML = `
                <td><b>${s.stocktakeID}</b></td>
                <td>${s.stocktakeDate}</td>
                <td>${s.createdByName}</td>
                <td>${s.scopeText}</td>
                <td style="text-align:right;">${s.itemCount}</td>
                <td style="text-align:right;font-weight:600;color:${diffColor};">${s.diffCount}</td>
                <td><span class="badge ${statusClass}">${s.statusText}</span></td>
                <td style="white-space:nowrap;">${actionsHtml}</td>`;
            fragment.appendChild(tr);
        });
    }

    tbody.innerHTML = '';
    tbody.appendChild(fragment);
}

async function openCountStocktake(stocktakeID) {
    currentStocktakeID = stocktakeID;

    try {
        const data = await chrome.webview.hostObjects.StocktakeService.GetStocktakeDetail(stocktakeID);
        const items = JSON.parse(data);
        const stocktakeInfo = (stocktakeCache || []).find(s => s.stocktakeID === stocktakeID) || {};

        const title = document.getElementById('detailTitle');
        const content = document.getElementById('detailContent');

        title.textContent = `📝 Kiểm đếm - ${stocktakeID}`;

        let html = `
            <div class="receipt-info-wrapper">
                <div class="receipt-info-grid">
                    <div class="info-item"><span class="info-label">Mã phiếu:</span><span class="info-value">${stocktakeID}</span></div>
                    <div class="info-item"><span class="info-label">Ngày:</span><span class="info-value">${stocktakeInfo.stocktakeDate || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Người lập:</span><span class="info-value">${stocktakeInfo.createdByName || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Số mặt hàng:</span><span class="info-value">${items.length}</span></div>
                </div>
                <div class="receipt-actions">
                    <button onclick="exportCountStocktake('${stocktakeID}')" class="btn-export btn-export-count">⬇ Xuất Excel</button>
                </div>
            </div>
            <table>
                <thead><tr>
                    <th>Mã</th><th>Tên hàng</th><th>Vị trí</th><th style="text-align:right;">Tồn HT</th><th style="text-align:right;">Thực tế</th><th style="text-align:right;">Chênh lệch</th>
                </tr></thead><tbody>`;

        items.forEach(item => {
            const actualValue = item.actualQuantity !== null ? item.actualQuantity : '';
            const diff = item.differenceQuantity !== null ? item.differenceQuantity : 0;
            const diffColor = diff > 0 ? '#059669' : (diff < 0 ? '#dc2626' : '#475569');

            html += `<tr data-detail-id="${item.stocktakeDetailID}" data-system-qty="${item.systemQuantity}">
                <td><b>${item.productID}</b></td>
                <td>${item.productName}</td>
                <td>${item.locationName || item.locationID || '—'}</td>
                <td style="text-align:right;">${item.systemQuantity.toLocaleString()}</td>
                <td style="text-align:right;">
                    <input type="number" class="count-actual" value="${actualValue}" min="0" step="1" style="width:75px;padding:4px;text-align:right;" oninput="validateNonNegative(this); updateCountDifference(this)" onkeydown="return preventNegative(event)">
                </td>
                <td class="count-diff" style="text-align:right;font-weight:600;color:${diffColor};">${diff > 0 ? '+' : ''}${diff}</td>
            </tr>`;
        });

        html += `</tbody></table>
            <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end;">
                <button onclick="saveCountedQuantities()" style="background:#0f766e;color:white;padding:8px 20px;border:none;border-radius:6px;font-weight:600;cursor:pointer;">💾 Lưu số lượng đã đếm</button>
                <button onclick="closeDetail()" class="gray" style="padding:8px 20px;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Hủy</button>
            </div>`;

        content.innerHTML = html;
        document.getElementById('detailOverlay').classList.add('show');

        window._currentCountData = { stocktakeID, info: stocktakeInfo, items };
    } catch (ex) {
        console.error('Lỗi mở form đếm:', ex);
        alert('❌ Lỗi: ' + ex.message);
    }
}

function exportCountStocktake(stocktakeID) {
    const data = window._currentCountData;
    if (!data) { alert('⚠️ Chưa có dữ liệu để xuất!'); return; }

    const info = data.info || {};
    const items = data.items || [];

    exportStocktakeReport({
        soPhieu: stocktakeID,
        loai: 'count',
        ngay: info.stocktakeDate || '',
        nguoiLap: info.createdByName || '',
        scope: info.scopeText || '',
        trangThai: info.statusText || '',
        items: items.map(item => ({
            maHang: item.productID,                                    // ⭐ SỬA
            tenHang: item.productName,                                 // ⭐ SỬA
            viTri: item.locationName || item.locationID || '',         // ⭐ SỬA
            tonHT: item.systemQuantity || 0,                           // ⭐ SỬA
            thucTe: item.actualQuantity,                               // ⭐ SỬA
            chenhLech: item.differenceQuantity,                        // ⭐ SỬA
            trangThai: _countStatusText(item.countStatus)              // ⭐ SỬA
        }))
    });
}

function updateCountDifference(input) {
    const row = input.closest('tr');
    const systemQty = parseInt(row.dataset.systemQty) || 0;
    const actualQty = parseInt(input.value) || 0;
    const diff = actualQty - systemQty;

    const diffCell = row.querySelector('.count-diff');
    diffCell.textContent = diff > 0 ? `+${diff}` : diff;

    if (diff > 0) diffCell.style.color = '#059669';
    else if (diff < 0) diffCell.style.color = '#dc2626';
    else diffCell.style.color = '#475569';
}

async function saveCountedQuantities() {
    const rows = document.querySelectorAll('#detailContent table tbody tr');
    const items = [];
    let hasError = false;

    rows.forEach(row => {
        const detailID = parseInt(row.dataset.detailId);
        const systemQty = parseInt(row.dataset.systemQty) || 0;
        const actualInput = row.querySelector('.count-actual');
        const actualQty = parseInt(actualInput.value);

        if (isNaN(actualQty) || actualQty < 0) { hasError = true; return; }

        items.push({
            stocktakeDetailID: detailID,
            actualQuantity: actualQty,
            systemQuantity: systemQty,
            notes: ''
        });
    });

    if (hasError || items.length === 0) {
        alert('❌ Vui lòng nhập số lượng thực tế cho tất cả mặt hàng!');
        return;
    }

    try {
        const result = await chrome.webview.hostObjects.StocktakeService.SaveCountedQuantities(
            currentStocktakeID, JSON.stringify(items)
        );

        if (result.startsWith('success:')) {
            alert('✅ ' + result.substring(8));
            closeDetail();
            stocktakeCache = null;
            loadStocktakes();
        } else if (result.startsWith('error:')) {
            alert('❌ ' + result.substring(6));
        } else {
            alert('❌ ' + result);
        }
    } catch (ex) {
        alert('❌ Lỗi: ' + ex.message);
    }
}

async function cancelStocktake(stocktakeID) {
    if (!currentUser || !currentUser.isAdmin) { alert('Bạn không có quyền thực hiện.'); return; }

    const reason = prompt(`Nhập lý do hủy phiếu ${stocktakeID}:`);
    if (reason === null) return;
    if (!reason.trim()) { alert('❌ Vui lòng nhập lý do hủy!'); return; }

    if (!confirm(`Bạn có chắc muốn hủy phiếu ${stocktakeID}?`)) return;

    try {
        const result = await chrome.webview.hostObjects.StocktakeService.CancelStocktake(stocktakeID, reason.trim());
        if (result.startsWith('success:')) {
            alert('✅ ' + result.substring(8));
            loadStocktakes();
        } else if (result.startsWith('error:')) {
            alert('❌ ' + result.substring(6));
        } else {
            alert('❌ ' + result);
        }
    } catch (ex) {
        alert('❌ Lỗi: ' + ex.message);
    }
}

async function viewStocktakeDetail(stocktakeID) {
    currentViewStocktakeID = stocktakeID;
    try {
        const data = await chrome.webview.hostObjects.StocktakeService.GetStocktakeDetail(stocktakeID);
        const items = JSON.parse(data);
        const stocktakeInfo = (stocktakeCache || []).find(s => s.stocktakeID === stocktakeID) || {};

        const title = document.getElementById('detailTitle');
        const content = document.getElementById('detailContent');

        title.textContent = `📋 Chi tiết phiếu kiểm kê: ${stocktakeID}`;

        const totalItems = items.length;
        const diffCount = items.filter(x => x.countStatus === 2 && x.differenceQuantity !== 0).length;

        let html = `
            <div class="receipt-info-wrapper">
                <div class="receipt-info-grid">
                    <div class="info-item"><span class="info-label">Mã phiếu:</span><span class="info-value">${stocktakeID}</span></div>
                    <div class="info-item"><span class="info-label">Ngày kiểm kê:</span><span class="info-value">${stocktakeInfo.stocktakeDate || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Người lập:</span><span class="info-value">${stocktakeInfo.createdByName || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Phạm vi:</span><span class="info-value">${stocktakeInfo.scopeText || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Trạng thái:</span><span class="info-value">${stocktakeInfo.statusText || '—'}</span></div>
                    <div class="info-item"><span class="info-label">Số mặt hàng:</span><span class="info-value">${totalItems}</span></div>
                    <div class="info-item"><span class="info-label">Chênh lệch:</span><span class="info-value" style="color:${diffCount > 0 ? '#dc2626' : '#059669'};">${diffCount}</span></div>
                </div>
                <div class="receipt-actions">
                    <button onclick="exportStocktakeDetail('${stocktakeID}')" class="btn-export">⬇ Xuất Excel</button>
                </div>
            </div>
            <table>
                <thead><tr>
                    <th>Mã</th><th>Tên hàng</th><th>Vị trí</th><th style="text-align:right;">Tồn HT</th><th style="text-align:right;">Thực tế</th><th style="text-align:right;">Chênh lệch</th><th>Trạng thái</th>
                </tr></thead><tbody>`;

        items.forEach(item => {
            const actual = item.actualQuantity !== null ? item.actualQuantity.toLocaleString() : '—';
            const diff = item.differenceQuantity !== null ? item.differenceQuantity : null;
            let diffHtml = '—';
            if (diff !== null) {
                const color = diff > 0 ? '#059669' : (diff < 0 ? '#dc2626' : '#475569');
                diffHtml = `<span style="color:${color};font-weight:600;">${diff > 0 ? '+' : ''}${diff}</span>`;
            }

            const statusText = item.countStatus === 0 ? '⏳ Chưa đếm' :
                item.countStatus === 1 ? '✅ Đã đếm' :
                    item.countStatus === 2 ? '⚠️ Chênh lệch' :
                        item.countStatus === 3 ? '✔️ Đã xác nhận' : '';

            html += `<tr>
                <td><b>${item.productID}</b></td>
                <td>${item.productName}</td>
                <td>${item.locationName || item.locationID || '—'}</td>
                <td style="text-align:right;">${item.systemQuantity.toLocaleString()}</td>
                <td style="text-align:right;">${actual}</td>
                <td style="text-align:right;">${diffHtml}</td>
                <td style="font-size:11px;">${statusText}</td>
            </tr>`;
        });

        html += `</tbody></table>`;
        content.innerHTML = html;
        document.getElementById('detailOverlay').classList.add('show');

        window._currentStocktakeData = { stocktakeID, info: stocktakeInfo, items };
    } catch (ex) {
        console.error('Lỗi tải chi tiết:', ex);
        alert('❌ Lỗi tải chi tiết: ' + ex.message);
    }
}

function exportStocktakeDetail(stocktakeID) {
    const data = window._currentStocktakeData;
    if (!data) { alert('⚠️ Chưa có dữ liệu để xuất!'); return; }

    const info = data.info || {};
    const items = data.items || [];

    exportStocktakeReport({
        soPhieu: stocktakeID,
        loai: 'detail',
        ngay: info.stocktakeDate || '',
        nguoiLap: info.createdByName || '',
        scope: info.scopeText || '',
        trangThai: info.statusText || '',
        items: items.map(item => ({
            maHang: item.productID,                                    // ⭐ SỬA
            tenHang: item.productName,                                 // ⭐ SỬA
            viTri: item.locationName || item.locationID || '',         // ⭐ SỬA
            tonHT: item.systemQuantity || 0,                           // ⭐ SỬA
            thucTe: item.actualQuantity,                               // ⭐ SỬA
            chenhLech: item.differenceQuantity,                        // ⭐ SỬA
            trangThai: _countStatusText(item.countStatus)              // ⭐ SỬA
        }))
    });
}

// Helper chuyển số thành text
function _countStatusText(status) {
    switch (status) {
        case 0: return 'Chưa đếm';
        case 1: return 'Đã đếm';
        case 2: return 'Chênh lệch';
        case 3: return 'Đã xác nhận';
        default: return '';
    }
}

// ===== XÁC NHẬN PHIẾU KIỂM KÊ =====
async function confirmStocktake(stocktakeID) {
    if (!currentUser || !currentUser.isAdmin) { alert('Bạn không có quyền thực hiện.'); return; }

    let items = [];
    try {
        const detailData = await chrome.webview.hostObjects.StocktakeService.GetStocktakeDetail(stocktakeID);
        items = JSON.parse(detailData);
    } catch (ex) {
        alert('❌ Lỗi tải chi tiết: ' + ex.message);
        return;
    }

    const diffItems = items.filter(x => x.countStatus === 2 && x.differenceQuantity !== 0);

    if (diffItems.length === 0) {
        if (!confirm(`Phiếu ${stocktakeID} không có chênh lệch.\nBạn có chắc muốn xác nhận?`)) return;

        try {
            const result = await chrome.webview.hostObjects.StocktakeService.ConfirmStocktake(
                stocktakeID, 'Không có chênh lệch'
            );
            if (result.startsWith('success:')) {
                alert('✅ ' + result.substring(8));
                loadStocktakes();
            } else if (result.startsWith('error:')) {
                alert('❌ ' + result.substring(6));
            } else {
                alert('❌ ' + result);
            }
        } catch (ex) {
            alert('❌ Lỗi: ' + ex.message);
        }
        return;
    }

    if (!confirm(`⚠️ Phiếu ${stocktakeID} có ${diffItems.length} mặt hàng chênh lệch.\n\nBạn có muốn điều chỉnh tồn kho không?\n\n- OK: Mở form điều chỉnh\n- Cancel: Dừng lại`)) {
        return;
    }

    await openConfirmAdjustPopup(stocktakeID, diffItems);
}

async function openConfirmAdjustPopup(stocktakeID, diffItems) {
    const rowsHtml = [];

    for (let i = 0; i < diffItems.length; i++) {
        const item = diffItems[i];
        let sources = [];
        try {
            const srcData = await chrome.webview.hostObjects.StocktakeService
                .GetBatchSourcesForAdjustment(item.productID);
            if (!srcData.startsWith('error:')) sources = JSON.parse(srcData);
        } catch (ex) {
            console.error('Lỗi tải chứng từ cho ' + item.productID, ex);
        }

        let optionsHtml = '<option value="">— Chọn chứng từ —</option>';
        sources.forEach((s, idx) => {
            const typeLabel = s.sourceType === 'RECEIPT' ? '📥 Nhập' : '📤 Xuất';
            optionsHtml += `<option value="${idx}" data-type="${s.sourceType}" data-detail-id="${s.sourceDetailID}" data-batch-id="${s.batchID}" data-remaining="${s.remainingQuantity}">
                ${typeLabel} - ${s.sourceID} (lô #${s.batchID}) - Còn: ${s.remainingQuantity}
            </option>`;
        });

        const diff = item.differenceQuantity;
        const diffColor = diff > 0 ? '#059669' : '#dc2626';
        const diffText = diff > 0 ? `+${diff}` : `${diff}`;

        rowsHtml.push(`<tr data-detail-id="${item.stocktakeDetailID}" data-product-id="${item.productID}" data-difference="${diff}">
            <td><b>${item.productID}</b></td>
            <td>${item.productName}</td>
            <td>${item.locationName || item.locationID || '—'}</td>
            <td style="text-align:right;">${item.systemQuantity.toLocaleString()}</td>
            <td style="text-align:right;">${item.actualQuantity !== null ? item.actualQuantity.toLocaleString() : '—'}</td>
            <td style="text-align:right;color:${diffColor};font-weight:700;">${diffText}</td>
            <td><select class="adjust-source" style="width:100%;padding:4px;font-size:12px;" onchange="onAdjustSourceChange(this)">${optionsHtml}</select></td>
            <td><input type="text" class="adjust-reason" placeholder="Lý do..." style="width:100%;padding:4px;font-size:12px;"></td>
        </tr>`);
    }

    const html = `
        <div style="font-size:13px;margin-bottom:10px;padding:10px;background:#fef3c7;border-left:4px solid #f59e0b;border-radius:4px;">
            ⚠️ Phiếu <b>${stocktakeID}</b> có <b>${diffItems.length}</b> mặt hàng chênh lệch. Vui lòng chọn chứng từ điều chỉnh cho từng mặt hàng.
        </div>
        <div style="max-height:400px;overflow-y:auto;">
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
                <thead style="position:sticky;top:0;background:#f1f5f9;z-index:1;">
                    <tr>
                        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Mã</th>
                        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Tên hàng</th>
                        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Vị trí</th>
                        <th style="border:1px solid #cbd5e1;padding:6px;text-align:right;">Tồn HT</th>
                        <th style="border:1px solid #cbd5e1;padding:6px;text-align:right;">Thực tế</th>
                        <th style="border:1px solid #cbd5e1;padding:6px;text-align:right;">Lệch</th>
                        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;min-width:220px;">Chứng từ điều chỉnh *</th>
                        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;min-width:150px;">Lý do *</th>
                    </tr>
                </thead>
                <tbody>${rowsHtml.join('')}</tbody>
            </table>
        </div>
        <div id="confirmAdjustError" style="color:#e88484;margin-top:8px;display:none;font-size:12px;"></div>
        <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end;">
            <button onclick="submitConfirmAdjust('${stocktakeID}')" style="background:#0f766e;color:white;padding:8px 20px;border:none;border-radius:6px;font-weight:600;cursor:pointer;">💾 Xác nhận điều chỉnh</button>
            <button onclick="closeDetail()" class="gray" style="padding:8px 20px;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Hủy</button>
        </div>`;

    document.getElementById('detailTitle').textContent = `🔧 Điều chỉnh tồn kho - ${stocktakeID}`;
    document.getElementById('detailContent').innerHTML = html;
    document.getElementById('detailOverlay').classList.add('show');
}

function onAdjustSourceChange(select) {
    const row = select.closest('tr');
    const diff = parseInt(row.dataset.difference) || 0;
    const opt = select.options[select.selectedIndex];
    if (!opt.value) return;

    const remaining = parseInt(opt.dataset.remaining) || 0;

    if (diff < 0 && Math.abs(diff) > remaining) {
        select.style.borderColor = '#dc2626';
        select.style.backgroundColor = '#fef2f2';
        select.title = `⚠️ Cần giảm ${Math.abs(diff)} nhưng lô chỉ còn ${remaining}`;
    } else {
        select.style.borderColor = '';
        select.style.backgroundColor = '';
        select.title = '';
    }
}

async function submitConfirmAdjust(stocktakeID) {
    const errEl = document.getElementById('confirmAdjustError');
    errEl.style.display = 'none';

    const rows = document.querySelectorAll('#detailContent table tbody tr');
    const adjustments = [];

    for (const row of rows) {
        const detailID = parseInt(row.dataset.detailId);
        const productID = row.dataset.productId;
        const select = row.querySelector('.adjust-source');
        const reasonInput = row.querySelector('.adjust-reason');

        if (!select.value) {
            errEl.textContent = `❌ Vui lòng chọn chứng từ cho mặt hàng ${productID}`;
            errEl.style.display = 'block';
            return;
        }
        if (!reasonInput.value.trim()) {
            errEl.textContent = `❌ Vui lòng nhập lý do cho mặt hàng ${productID}`;
            errEl.style.display = 'block';
            return;
        }

        const opt = select.options[select.selectedIndex];
        adjustments.push({
            stocktakeDetailID: detailID,
            productID,
            sourceType: opt.dataset.type,
            sourceDetailID: parseInt(opt.dataset.detailId),
            batchID: parseInt(opt.dataset.batchId),
            reason: reasonInput.value.trim()
        });
    }

    if (!confirm(`Bạn có chắc muốn điều chỉnh ${adjustments.length} mặt hàng và xác nhận phiếu ${stocktakeID}?`)) return;

    for (const adj of adjustments) {
        try {
            const result = await chrome.webview.hostObjects.StocktakeService.AdjustBatchSource(
                adj.stocktakeDetailID, adj.sourceType, adj.sourceDetailID, adj.batchID, 0, adj.reason
            );

            if (!result.startsWith('success:')) {
                errEl.textContent = `❌ Lỗi điều chỉnh ${adj.productID}: ${result.substring(6) || result}`;
                errEl.style.display = 'block';
                return;
            }
        } catch (ex) {
            errEl.textContent = `❌ Lỗi kết nối khi điều chỉnh ${adj.productID}: ${ex.message}`;
            errEl.style.display = 'block';
            return;
        }
    }

    try {
        const result = await chrome.webview.hostObjects.StocktakeService.ConfirmStocktake(
            stocktakeID, 'Đã điều chỉnh tồn kho'
        );
        if (result.startsWith('success:')) {
            alert('✅ ' + result.substring(8));
            closeDetail();
            loadStocktakes();
        } else if (result.startsWith('error:')) {
            errEl.textContent = '❌ ' + result.substring(6);
            errEl.style.display = 'block';
        } else {
            errEl.textContent = '❌ ' + result;
            errEl.style.display = 'block';
        }
    } catch (ex) {
        errEl.textContent = '❌ Lỗi xác nhận: ' + ex.message;
        errEl.style.display = 'block';
    }
}
// ===== TỰ ĐỘNG CẬP NHẬT SAU MỖI 10 GIÂY =====
setInterval(() => {
    const isCheckPage = document.getElementById('check')?.classList.contains('on');
    const formEl = document.getElementById('check-form');
    // ⭐ Sửa: Kiểm tra form KHÔNG hiển thị
    const isFormHidden = !formEl || formEl.style.display !== 'block';
    const isPopupHidden = !document.getElementById('detailOverlay')?.classList.contains('show');

    if (isLoggedIn && isCheckPage && isFormHidden && isPopupHidden) {
        loadStocktakes();
    }
}, 10000);