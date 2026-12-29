// ==========================================
// QUẢN LÝ TỒN KHO
// ==========================================

let inventoryList = [];
let filteredInventory = [];

async function loadInventorySummary() {
    try {
        const keyword = document.getElementById('searchInventory')?.value || '';
        const statusFilter = document.getElementById('stockStatusFilter')?.value || 'all';

        const data = await chrome.webview.hostObjects.InventoryService.GetProductInventorySummary(
            keyword, statusFilter
        );
        inventoryList = JSON.parse(data);
        filteredInventory = [...inventoryList];
        renderInventoryTable(filteredInventory);
    } catch (ex) {
        console.error('Lỗi tải tồn kho:', ex);
        alert('❌ Lỗi tải tồn kho: ' + ex.message);
    }
}

function renderInventoryTable(items) {
    const tbody = document.getElementById('inventoryTableBody');
    const countEl = document.getElementById('inventoryCount');
    tbody.innerHTML = '';

    const statusFilter = document.getElementById('stockStatusFilter')?.value || 'all';
    let displayItems = items;
    if (statusFilter === 'instock') displayItems = items.filter(item => item.inStock === true);
    else if (statusFilter === 'outofstock') displayItems = items.filter(item => item.inStock === false);

    if (countEl) countEl.textContent = `📊 ${displayItems.length} sản phẩm`;

    if (!displayItems || displayItems.length === 0) {
        tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;color:#94a3b8;">Không có dữ liệu tồn kho</td></tr>';
        return;
    }

    displayItems.forEach(item => {
        const tr = document.createElement('tr');
        const statusHtml = item.inStock
            ? `<span style="color:#059669;font-weight:400;"> Còn hàng</span>`
            : `<span style="color:#dc2626;font-weight:400;"> Hết hàng</span>`;

        const quantityColor = item.totalQuantity === 0 ? '#dc2626' : '#059669';
        const batchClass = item.batchCount > 0 ? 'batch-count has-batch' : 'batch-count';

        tr.innerHTML = `
    <td><span class="product-code">${item.productID}</span></td>
    <td>${item.productName}</td>
    <td><span class="badge blue">${item.categoryID}</span></td>
    <td>${item.unit}</td>
    <td>${item.locationName || '—'}</td>
    <td class="text-right"><span style="color:${quantityColor};font-weight:700;">${item.totalQuantity.toLocaleString()}</span></td>
    <td class="text-center"><span class="${batchClass}">${item.batchCount}</span></td>
    <td class="text-right">$${Number(item.unitPrice || 0).toFixed(2)}</td>
    <td style="font-size:12px;">${item.lastReceivedDate || '—'}</td>
    <td>${statusHtml}</td>
    <td>
        <div class="action-buttons">
            <button onclick="showProductBatches('${item.productID}')" class="btn-view" ${item.batchCount === 0 ? 'disabled' : ''}>
                📦 Xem lô
            </button>
        </div>
    </td>`;
        tbody.appendChild(tr);
    });
}

function filterInventory() {
    const keyword = document.getElementById('searchInventory')?.value || '';

    let filtered = inventoryList;

    if (keyword) {
        const lowerKeyword = keyword.toLowerCase();
        filtered = filtered.filter(item =>
            item.productID.toLowerCase().includes(lowerKeyword) ||
            item.productName.toLowerCase().includes(lowerKeyword) ||
            item.categoryID.toLowerCase().includes(lowerKeyword) ||
            (item.categoryName && item.categoryName.toLowerCase().includes(lowerKeyword)) ||
            (item.locationName && item.locationName.toLowerCase().includes(lowerKeyword)) ||
            (item.locationID && item.locationID.toLowerCase().includes(lowerKeyword))
        );
    }

    renderInventoryTable(filtered);
}

async function showProductBatches(productID) {
    try {
        const data = await chrome.webview.hostObjects.InventoryService.GetProductBatches(productID);
        const batches = JSON.parse(data);

        const overlay = document.getElementById('batchPopupOverlay');
        const popup = document.getElementById('batchPopup');
        const title = document.getElementById('batchPopupTitle');
        const content = document.getElementById('batchPopupContent');

        const product = inventoryList.find(p => p.productID === productID);

        title.innerHTML = `📦 Tồn kho theo lô - <span class="product-code">${productID}</span>`;

        if (!batches || batches.length === 0) {
            content.innerHTML = `
                <div class="empty-message">
                    <span class="icon">📭</span>
                    <p style="font-size:16px;color:#475569;">Sản phẩm <strong>${productID}</strong> hiện không có lô hàng nào còn tồn.</p>
                    <button onclick="closeBatchPopup()" style="margin-top:16px;padding:8px 24px;border:none;border-radius:6px;background:#0f766e;color:white;cursor:pointer;font-weight:600;">Đóng</button>
                </div>`;
        } else {
            const totalRemaining = batches.reduce((sum, b) => sum + b.remainingQuantity, 0);
            const totalOriginal = batches.reduce((sum, b) => sum + b.originalQuantity, 0);
            let categoryName = product?.categoryID || '';

            let html = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid #e2e8f0;">
                    <div style="font-weight:600;font-size:15px;color:#0f766e;">📦 ${product?.productName || productID}</div>
                    <button onclick="exportProductBatches('${productID}')" style="padding:8px 16px;border:none;border-radius:6px;background:#0f766e;color:white;cursor:pointer;font-weight:600;font-size:12px;white-space:nowrap;">⬇ Xuất Excel</button>
                </div>
                <div class="batch-info" style="margin-bottom:16px;">
                    <div class="info-item"><span class="label">🏷️ Loại:</span><span class="value">${categoryName}</span></div>
                    <div class="info-item"><span class="label">📐 ĐVT:</span><span class="value">${product?.unit || ''}</span></div>
                    <div class="info-item"><span class="label">📊 Tổng tồn:</span><span class="value highlight">${totalRemaining.toLocaleString()} ${product?.unit || ''}</span></div>
                    <div class="info-item"><span class="label">📦 Số lô:</span><span class="value">${batches.length}</span></div>
                    <div class="info-item"><span class="label">📍 Vị trí:</span><span class="value">${product?.locationName || '—'}</span></div>
                </div>
                <div class="batch-table-wrap" style="margin-top:20px;">
                    <table>
                        <thead><tr>
                            <th style="width:70px;">Mã lô</th>
                            <th>Vị trí</th>
                            <th style="text-align:right;width:90px;">SL nhập</th>
                            <th style="text-align:right;width:90px;">Còn lại</th>
                            <th style="text-align:right;width:100px;">Đơn giá</th>
                            <th style="text-align:center;width:140px;">Ngày nhập</th>
                            <th style="text-align:center;width:120px;">Phiếu nhập</th>
                        </tr></thead><tbody>`;

            batches.forEach(batch => {
                html += `<tr>
                    <td><span class="batch-id">#${batch.batchID}</span></td>
                    <td>${batch.locationName || batch.locationID}</td>
                    <td class="text-right">${batch.originalQuantity.toLocaleString()}</td>
                    <td class="text-right"><span class="qty-remain">${batch.remainingQuantity.toLocaleString()}</span></td>
                    <td class="text-right"><span class="price">$${Number(batch.unitPrice || 0).toFixed(2)}</span></td>
                    <td class="text-center" style="font-size:12px;">${batch.receivedDate}</td>
                    <td class="text-center"><span class="badge blue">${batch.receiptID}</span></td>
                </tr>`;
            });

            html += `</tbody></table></div>`;
            content.innerHTML = html;

            window._currentBatchData = {
                productID: productID,
                product: product,
                batches: batches,
                totalRemaining: totalRemaining,
                totalOriginal: totalOriginal
            };
        }

        overlay.classList.add('show');
        popup.classList.add('show');
    } catch (ex) {
        console.error('Lỗi tải lô hàng:', ex);
        alert('❌ Lỗi tải lô hàng: ' + ex.message);
    }
}

function exportProductBatches(productID) {
    const data = window._currentBatchData;
    if (!data) { alert('⚠️ Chưa có dữ liệu để xuất!'); return; }

    const product = data.product || {};
    const batches = data.batches || [];

    exportProductBatchReport({
        productID: productID,
        product: product,
        batches: batches,
        totalRemaining: data.totalRemaining,
        totalOriginal: data.totalOriginal
    });
}
// ===== TỰ ĐỘNG CẬP NHẬT SAU MỖI 10 GIÂY =====
setInterval(() => {
    const isInvPage = document.getElementById('inv')?.classList.contains('on');
    const isPopupHidden = !document.getElementById('batchPopupOverlay')?.classList.contains('show');

    if (isLoggedIn && isInvPage && isPopupHidden) {
        loadInventorySummary();
    }
}, 10000);