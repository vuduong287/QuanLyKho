// ==========================================
// DỮ LIỆU TĨNH SƠ ĐỒ KHO
// ==========================================

const inventoryData = {
    'A1': {
        name: 'Khu A1 - Kệ 1 Tầng 1', color: '#1a73e8', total: 2450, items: [
            { code: 'TN001', name: 'Thùng nhựa xanh dương 60L', qty: 1250, unit: 'Cái' },
            { code: 'TN002', name: 'Thùng nhựa xanh lá 40L', qty: 800, unit: 'Cái' },
            { code: 'TN003', name: 'Thùng nhựa tím 30L', qty: 400, unit: 'Cái' }
        ]
    },
    'A2': {
        name: 'Khu A2 - Kệ 1 Tầng 2', color: '#2196f3', total: 1820, items: [
            { code: 'PL001', name: 'Pallet xanh 1.2x1m', qty: 820, unit: 'Cái' },
            { code: 'PL002', name: 'Pallet đen 1x1m', qty: 600, unit: 'Cái' },
            { code: 'PL003', name: 'Pallet vàng 1.2x1.2m', qty: 400, unit: 'Cái' }
        ]
    },
    'B1': {
        name: 'Khu B1 - Kệ 3 Tầng 1', color: '#2e7d32', total: 1300, items: [
            { code: 'DM001', name: 'Dầu máy 15W-40', qty: 700, unit: 'Lít' },
            { code: 'DM002', name: 'Dầu máy 10W-30', qty: 600, unit: 'Lít' }
        ]
    },
    'B2': {
        name: 'Khu B2 - Kệ 3 Tầng 2', color: '#43a047', total: 860, items: [
            { code: 'PT001', name: 'Phụ tùng máy A', qty: 360, unit: 'Cái' },
            { code: 'PT002', name: 'Phụ tùng máy B', qty: 280, unit: 'Cái' },
            { code: 'PT003', name: 'Phụ tùng máy C', qty: 220, unit: 'Cái' }
        ]
    },
    'C1': {
        name: 'Khu C1 - Kệ 4 Tầng 1', color: '#e65100', total: 420, items: [
            { code: 'HT001', name: 'Thùng tái sử dụng loại 1', qty: 250, unit: 'Cái' },
            { code: 'HT002', name: 'Pallet tái sử dụng', qty: 170, unit: 'Cái' }
        ]
    },
    'C2': {
        name: 'Khu C2 - Kệ 4 Tầng 2', color: '#f57c00', total: 380, items: [
            { code: 'KH001', name: 'Hàng khác loại A', qty: 200, unit: 'Cái' },
            { code: 'KH002', name: 'Hàng khác loại B', qty: 180, unit: 'Cái' }
        ]
    },
    'D1': {
        name: 'Khu D1', color: '#6a1b9a', total: 562, items: [
            { code: 'HH001', name: 'Pallet sắt chờ thanh lý', qty: 300, unit: 'Cái' },
            { code: 'HH002', name: 'Máy móc chờ thanh lý', qty: 262, unit: 'Cái' }
        ]
    },
    'D2': {
        name: 'Khu D2', color: '#8e24aa', total: 200, items: [
            { code: 'KH003', name: 'Hàng dự trữ A', qty: 200, unit: 'Cái' }
        ]
    },
    'E1': {
        name: '⚠️ Khu E1 - Đặc biệt nguy hiểm', color: '#c62828', total: 150, items: [
            { code: 'DG002', name: 'Dầu gia công đặc biệt', qty: 150, unit: 'Lít' }
        ]
    },
    'E2': {
        name: 'Khu E2 - Hạn chế', color: '#d32f2f', total: 80, items: [
            { code: 'DG003', name: 'Dầu chuyên dụng', qty: 80, unit: 'Lít' }
        ]
    }
};

// ===== HIỂN THỊ CHI TIẾT KHU =====
function showZoneDetail(code, color) {
    const data = inventoryData[code];
    if (!data) { alert('Không có dữ liệu'); return; }

    document.getElementById('popupOverlay').classList.add('show');
    document.getElementById('zonePopup').classList.add('show');
    document.getElementById('popupTitle').innerHTML =
        '<span class="popup-color" style="background:' + color + ';"></span> ' +
        data.name + ' — <span style="color:' + color + ';">' + data.total.toLocaleString() + ' đv</span>';

    let html = '<table class="popup-table"><thead><tr><th>Mã</th><th>Tên hàng</th><th style="text-align:right;">Số lượng</th><th>ĐVT</th></tr></thead><tbody>';
    data.items.forEach(i => {
        html += '<tr><td><b>' + i.code + '</b></td><td>' + i.name + '</td><td style="text-align:right;font-weight:700;">' + i.qty.toLocaleString() + '</td><td>' + i.unit + '</td></tr>';
    });
    html += '</tbody></table><div class="popup-total">Tổng tồn: <span style="color:' + color + ';">' + data.total.toLocaleString() + '</span> đơn vị</div>';
    document.getElementById('popupContent').innerHTML = html;
}