// ==========================================
// BÁO CÁO NHẬP - XUẤT - TỒN
// ==========================================

let reportData = [];

function initReportDates() {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);

    const fmt = (d) => d.toISOString().slice(0, 10);

    const fromEl = document.getElementById('reportFromDate');
    const toEl = document.getElementById('reportToDate');

    if (fromEl && !fromEl.value) fromEl.value = fmt(firstDay);
    if (toEl && !toEl.value) toEl.value = fmt(today);
}

async function loadReportCategories() {
    try {
        const data = await chrome.webview.hostObjects.ReportService.GetCategoriesForFilter();
        const categories = JSON.parse(data);
        const select = document.getElementById('reportCategoryFilter');

        select.innerHTML = '<option value="all">📂 Tất cả loại</option>';
        categories.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.categoryID;
            opt.textContent = cat.categoryName;
            select.appendChild(opt);
        });
    } catch (ex) {
        console.error('Lỗi tải loại hàng:', ex);
    }
}

async function loadReport() {
    const fromDate = document.getElementById('reportFromDate')?.value;
    const toDate = document.getElementById('reportToDate')?.value;
    const categoryID = document.getElementById('reportCategoryFilter')?.value || 'all';
    const reportType = document.getElementById('reportTypeFilter')?.value || 'both';

    if (!fromDate || !toDate) {
        alert('❌ Vui lòng chọn khoảng thời gian!');
        return;
    }
    if (new Date(fromDate) > new Date(toDate)) {
        alert('❌ Ngày bắt đầu không thể lớn hơn ngày kết thúc!');
        return;
    }

    const tbody = document.getElementById('reportTableBody');
    tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:20px;color:#94a3b8;">⏳ Đang tải báo cáo...</td></tr>';

    try {
        const [reportRes, summaryRes] = await Promise.all([
            chrome.webview.hostObjects.ReportService.GetInventoryReport(fromDate, toDate, categoryID),
            chrome.webview.hostObjects.ReportService.GetSummary(fromDate, toDate, reportType)
        ]);

        if (reportRes.startsWith('error:')) {
            tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:20px;color:#dc2626;">❌ ${reportRes.substring(6)}</td></tr>`;
            return;
        }

        let reportDataAll = JSON.parse(reportRes);

        if (reportType === 'import') {
            reportDataAll = reportDataAll.filter(item => item.importQty > 0);
        } else if (reportType === 'export') {
            reportDataAll = reportDataAll.filter(item => item.exportQty > 0);
        } else {
            reportDataAll = reportDataAll.filter(item => item.importQty > 0 || item.exportQty > 0);
        }

        reportData = reportDataAll;

        updateReportColumns(reportType);
        renderReportTable(reportData);

        let summaryData = null;
        if (!summaryRes.startsWith('error:')) {
            summaryData = JSON.parse(summaryRes);
            renderReportSummary(summaryData, reportType);
        }

        // ⭐ LƯU DỮ LIỆU VÀO WINDOW để export dùng
        window._currentReportData = {
            fromDate: fromDate,
            toDate: toDate,
            reportType: reportType,
            categoryID: categoryID,
            items: reportData,
            summary: summaryData
        };
    } catch (ex) {
        console.error('Lỗi tải báo cáo:', ex);
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:20px;color:#dc2626;">❌ ${ex.message}</td></tr>`;
    }
}

function updateReportColumns(reportType) {
    const cols = {
        opening: document.querySelectorAll('.col-opening'),
        import: document.querySelectorAll('.col-import'),
        export: document.querySelectorAll('.col-export'),
        closing: document.querySelectorAll('.col-closing')
    };

    Object.values(cols).forEach(list => list.forEach(el => el.style.display = ''));

    if (reportType === 'import') {
        cols.export.forEach(el => el.style.display = 'none');
    } else if (reportType === 'export') {
        cols.import.forEach(el => el.style.display = 'none');
    }
}

function renderReportTable(items) {
    const tbody = document.getElementById('reportTableBody');
    const countEl = document.getElementById('reportCount');
    const reportType = document.getElementById('reportTypeFilter')?.value || 'both';

    if (countEl) countEl.textContent = `📊 ${items.length} mặt hàng`;

    const fragment = document.createDocumentFragment();

    if (!items || items.length === 0) {
        const tr = document.createElement('tr');
        tr.innerHTML = '<td colspan="9" style="text-align:center;padding:20px;color:#94a3b8;">📭 Không có dữ liệu trong khoảng thời gian này</td>';
        fragment.appendChild(tr);
    } else {
        items.forEach(item => {
            const tr = document.createElement('tr');
            const closingColor = item.closingQty === 0 ? '#dc2626' : '#059669';
            const importColor = item.importQty > 0 ? '#059669' : '#94a3b8';
            const exportColor = item.exportQty > 0 ? '#dc2626' : '#94a3b8';

            let importCell = '';
            let exportCell = '';

            if (reportType === 'import') {
                importCell = `<td class="col-import" style="text-align:right;color:${importColor};font-weight:600;">+${item.importQty.toLocaleString()}</td>`;
            } else if (reportType === 'export') {
                exportCell = `<td class="col-export" style="text-align:right;color:${exportColor};font-weight:600;">-${item.exportQty.toLocaleString()}</td>`;
            } else {
                importCell = `<td class="col-import" style="text-align:right;color:${importColor};font-weight:600;">+${item.importQty.toLocaleString()}</td>`;
                exportCell = `<td class="col-export" style="text-align:right;color:${exportColor};font-weight:600;">-${item.exportQty.toLocaleString()}</td>`;
            }

            tr.innerHTML = `
                <td><span class="product-code">${item.productID}</span></td>
                <td>${item.productName}</td>
                <td>${item.unit}</td>
                <td><span class="badge blue">${item.categoryName || '—'}</span></td>
                <td>${item.locationName || '—'}</td>
                <td class="col-opening" style="text-align:right;">${item.openingQty.toLocaleString()}</td>
                ${importCell}
                ${exportCell}
                <td class="col-closing" style="text-align:right;color:${closingColor};font-weight:700;">${item.closingQty.toLocaleString()}</td>`;
            fragment.appendChild(tr);
        });
    }

    tbody.innerHTML = '';
    tbody.appendChild(fragment);
}

function renderReportSummary(summary, reportType) {
    const container = document.getElementById('reportSummary');
    if (!container) return;

    let cards = [];

    // ⭐ Kiểm tra quyền Admin
    const isAdmin = currentUser && currentUser.isAdmin;

    if (reportType === 'import') {
        cards = [
            { icon: '📦', label: 'Tổng mặt hàng', value: summary.totalProducts.toLocaleString(), color: '#0f766e' },
            { icon: '📥', label: 'Phiếu nhập', value: summary.totalReceipts.toLocaleString(), color: '#059669' },
            { icon: '🔢', label: 'SL nhập', value: summary.totalImportQty.toLocaleString(), color: '#0ea5e9' }
        ];
        // ⭐ Chỉ Admin mới thấy giá trị tiền
        if (isAdmin) {
            cards.push({ icon: '💰', label: 'Giá trị nhập', value: '$' + Number(summary.totalImportValue || 0).toFixed(2), color: '#f59e0b' });
        }
    } else if (reportType === 'export') {
        cards = [
            { icon: '📦', label: 'Tổng mặt hàng', value: summary.totalProducts.toLocaleString(), color: '#0f766e' },
            { icon: '📤', label: 'Phiếu xuất', value: summary.totalIssues.toLocaleString(), color: '#dc2626' },
            { icon: '🔢', label: 'SL xuất', value: summary.totalExportQty.toLocaleString(), color: '#0ea5e9' }
        ];
        // ⭐ Chỉ Admin mới thấy giá trị tiền
        if (isAdmin) {
            cards.push({ icon: '💵', label: 'Giá trị xuất', value: '$' + Number(summary.totalExportValue || 0).toFixed(2), color: '#f59e0b' });
        }
    } else {
        // ⭐ CẢ HAI
        cards = [
            { icon: '📦', label: 'Tổng mặt hàng', value: summary.totalProducts.toLocaleString(), color: '#0f766e' },
            { icon: '📥', label: 'Phiếu nhập', value: summary.totalReceipts.toLocaleString(), color: '#059669' },
            { icon: '📤', label: 'Phiếu xuất', value: summary.totalIssues.toLocaleString(), color: '#dc2626' },
            { icon: '🔢', label: 'SL nhập', value: summary.totalImportQty.toLocaleString(), color: '#0ea5e9' },
            { icon: '🔢', label: 'SL xuất', value: summary.totalExportQty.toLocaleString(), color: '#0ea5e9' }
        ];
        // ⭐ Chỉ Admin mới thấy giá trị tiền
        if (isAdmin) {
            cards.push({ icon: '💰', label: 'Giá trị nhập', value: '$' + Number(summary.totalImportValue || 0).toFixed(2), color: '#f59e0b' });
            cards.push({ icon: '💵', label: 'Giá trị xuất', value: '$' + Number(summary.totalExportValue || 0).toFixed(2), color: '#f59e0b' });
        }
    }

    // ⭐ Grid: 4 cột/hàng, tự xuống hàng
    const cols = cards.length <= 4 ? cards.length : 4;
    container.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    container.style.gap = '12px';

    container.innerHTML = cards.map(card => `
        <div style="background:white;border:1px solid #e2e8f0;border-radius:8px;
                    padding:14px 16px;display:flex;align-items:center;gap:10px;
                    box-shadow:0 1px 3px rgba(0,0,0,0.05);">
            <div style="font-size:28px;">${card.icon}</div>
            <div style="flex:1;min-width:0;">
                <div style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;">${card.label}</div>
                <div style="font-size:17px;font-weight:700;color:${card.color};margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${card.value}</div>
            </div>
        </div>
    `).join('');
}
// ===== RESET GIAO DIỆN BÁO CÁO KHI ĐĂNG XUẤT =====
function resetReportUI() {
    // 1. Xóa dữ liệu bảng
    const tbody = document.getElementById('reportTableBody');
    if (tbody) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:20px;color:#94a3b8;">📭 Chưa có dữ liệu báo cáo</td></tr>';
    }

    // 2. Xóa các thẻ tổng hợp (summary)
    const summaryEl = document.getElementById('reportSummary');
    if (summaryEl) {
        summaryEl.innerHTML = '';
    }

    // 3. Reset số lượng mặt hàng
    const countEl = document.getElementById('reportCount');
    if (countEl) {
        countEl.textContent = '';
    }

    // 4. Xóa biến lưu trữ dữ liệu báo cáo (nếu có)
    if (typeof reportData !== 'undefined') {
        reportData = [];
    }
}
function exportReportToExcel() {
    // ⭐ Kiểm tra dữ liệu từ biến toàn cục `reportData` (đã khai báo đầu file)
    if (!reportData || reportData.length === 0) {
        alert('⚠️ Chưa có dữ liệu! Vui lòng bấm "📊 Xem báo cáo" trước.');
        return;
    }

    const fromDate = document.getElementById('reportFromDate')?.value || '';
    const toDate = document.getElementById('reportToDate')?.value || '';
    const reportType = document.getElementById('reportTypeFilter')?.value || 'both';

    exportNXTReport({
        fromDate: fromDate,
        toDate: toDate,
        reportType: reportType,
        items: reportData,
        summary: window._currentReportData?.summary || null
    });
}