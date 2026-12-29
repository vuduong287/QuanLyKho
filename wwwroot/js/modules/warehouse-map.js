// ==========================================
// WAREHOUSE MAP - SƠ ĐỒ KHO THỰC TẾ
// ==========================================
// Cấu hình kệ A, B
const RACK_CONFIG = {
    A: { racks: ['A1', 'A2', 'A3', 'A4'], floors: 4 },
    B: { racks: ['B1', 'B2', 'B3', 'B4'], floors: 3 }
};

// Cache tồn kho theo vị trí (tổng)
let locationStockCache = null;

// ⭐ Cache chi tiết tồn kho theo vị trí (từng lô)
let locationDetailCache = {};

// ==========================================
// LOAD TỒN KHO THEO VỊ TRÍ (từ C# service)
// ==========================================
async function loadLocationStock(forceReload = false) {
    if (locationStockCache && !forceReload) return locationStockCache;

    const hasWebView = typeof chrome !== 'undefined'
        && chrome.webview
        && chrome.webview.hostObjects;

    if (!hasWebView) {
        locationStockCache = {
            'D1-1': { qty: 120 }, 'D1-3': { qty: 45 }, 'D1-5': { qty: 78 },
            'D2-1': { qty: 30 }, 'D2-4': { qty: 200 }, 'D2-6': { qty: 15 },
            'A1-1': { qty: 50 }, 'A3-1': { qty: 88 },
            'B2-1': { qty: 75 }, 'B4-2': { qty: 40 },
            'C1': { qty: 300 }, 'C3': { qty: 120 },
            'E3': { qty: 88 }, 'E5': { qty: 45 },
            'F1': { qty: 12 }, 'F3': { qty: 25 },
        };
        return locationStockCache;
    }

    try {
        const data = await chrome.webview.hostObjects.WarehouseMapService.GetLocationSummary();
        const summary = JSON.parse(data);

        locationStockCache = {};
        summary.forEach(s => {
            locationStockCache[s.locationID] = {
                qty: Number(s.totalQty) || 0,
                productCount: s.productCount || 0,
                batchCount: s.batchCount || 0
            };
        });
        return locationStockCache;
    } catch (ex) {
        console.error('Lỗi loadLocationStock:', ex);
        locationStockCache = {};
        return {};
    }
}

// ==========================================
// ⭐ LOAD SẴN CHI TIẾT TẤT CẢ VỊ TRÍ
// ==========================================
async function preloadAllLocationDetails() {
    const hasWebView = typeof chrome !== 'undefined'
        && chrome.webview
        && chrome.webview.hostObjects;

    if (!hasWebView) {
        // Fallback demo — tạo chi tiết giả cho các vị trí có qty > 0
        console.warn('⚠️ Không có WebView2 — dùng demo chi tiết');
        locationDetailCache = {};
        Object.keys(locationStockCache || {}).forEach(locId => {
            const qty = locationStockCache[locId]?.qty || 0;
            if (qty > 0) {
                locationDetailCache[locId] = [{
                    productID: 'DEMO',
                    productName: `Hàng demo tại ${locId}`,
                    unit: 'Cái',
                    quantity: qty,
                    batchID: '1',
                    receivedDate: '01/01/2024',
                }];
            }
        });
        return;
    }

    try {
        const allLocations = Object.keys(locationStockCache || {});
        if (allLocations.length === 0) return;

        console.log(`⏳ Đang load chi tiết ${allLocations.length} vị trí...`);

        // Gọi 1 lần với TẤT CẢ vị trí (CSV)
        const data = await chrome.webview.hostObjects.WarehouseMapService
            .GetInventoryByLocations(allLocations.join(','));
        const items = JSON.parse(data);

        // Nhóm theo locationID
        const grouped = {};
        items.forEach(it => {
            if (!grouped[it.locationID]) grouped[it.locationID] = [];
            grouped[it.locationID].push(it);
        });

        locationDetailCache = grouped;

        console.log(`✅ Đã load chi tiết ${Object.keys(grouped).length} vị trí`);
    } catch (ex) {
        console.error('❌ Lỗi preload chi tiết:', ex);
    }
}

// ==========================================
// RENDER SƠ ĐỒ KHO
// ==========================================
async function renderWarehouseMap() {
    await loadLocationStock(true);
    await preloadAllLocationDetails();

    updateZoneColors();
    bindWarehouseEvents();
    updateWarehouseTotal();
}

// ==========================================
// CẬP NHẬT MÀU CÁC Ô THEO TỒN KHO
// ==========================================
function updateZoneColors() {
    document.querySelectorAll('.box-c').forEach(el => {
        const loc = el.dataset.loc;
        const qty = locationStockCache?.[loc]?.qty || 0;
        el.classList.toggle('has-stock', qty > 0);
    });

    document.querySelectorAll('.box-e').forEach(el => {
        const loc = el.dataset.loc;
        const qty = locationStockCache?.[loc]?.qty || 0;
        el.classList.toggle('has-stock', qty > 0);
    });

    document.querySelectorAll('.box-f, .box-f3').forEach(el => {
        const loc = el.dataset.loc;
        const qty = locationStockCache?.[loc]?.qty || 0;
        el.classList.toggle('has-stock', qty > 0);
    });

    document.querySelectorAll('.box-d').forEach(el => {
        const loc = el.dataset.loc;
        const qty = locationStockCache?.[loc]?.qty || 0;
        el.classList.toggle('has-stock', qty > 0);
    });
}

function updateWarehouseTotal() {
    let total = 0;
    Object.values(locationStockCache || {}).forEach(v => total += (v.qty || 0));
    const el = document.getElementById('warehouseTotal');
    if (el) el.textContent = `Tổng: ${total.toLocaleString('vi-VN')} đơn vị`;
}

// ==========================================
// GẮN SỰ KIỆN CLICK
// ==========================================
function bindWarehouseEvents() {
    // Các khu click 1 lần mở chi tiết
    document.querySelectorAll('.box-d, .box-c, .box-e, .box-f, .box-f3').forEach(el => {
        el.onclick = () => {
            const loc = el.dataset.loc;
            if (loc) openLocationDetail(loc);
        };
    });

    // Khu A/B — mở popup chọn tầng
    document.querySelectorAll('.box-a').forEach(el => {
        el.onclick = () => {
            const rack = el.dataset.rack;
            if (rack) openFloorSelect('A', rack);
        };
    });

    document.querySelectorAll('.box-b').forEach(el => {
        el.onclick = () => {
            const rack = el.dataset.rack;
            if (rack) openFloorSelect('B', rack);
        };
    });
}

// ==========================================
// POPUP CHỌN TẦNG CHO KỆ A / B
// ==========================================
let floorSelection = { zone: null, rack: null, selectedFloors: [] };

function openFloorSelect(zone, rack) {
    floorSelection.zone = zone;
    floorSelection.rack = rack;
    floorSelection.selectedFloors = [];

    const cfg = RACK_CONFIG[zone];
    const maxFloor = cfg.floors;

    document.getElementById('floorSelectTitle').textContent =
        `📚 ${rack} — Chọn tầng (${maxFloor} tầng)`;

    const content = document.getElementById('floorSelectContent');
    content.innerHTML = '';

    const group = document.createElement('div');
    group.className = 'floor-rack-group';

    const header = document.createElement('div');
    header.className = 'floor-rack-header';
    header.textContent = `Kệ ${rack}`;
    group.appendChild(header);

    const body = document.createElement('div');
    body.className = 'floor-rack-body';

    for (let f = 1; f <= maxFloor; f++) {
        const locId = `${rack}-${f}`;
        const qty = locationStockCache?.[locId]?.qty || 0;
        const lbl = document.createElement('label');
        lbl.className = 'floor-check';
        lbl.dataset.floor = f;
        lbl.innerHTML = `
            <input type="checkbox" value="${f}">
            <span>Tầng ${f}</span>
            <span style="color:#64748b;font-size:11px;">(${qty.toLocaleString('vi-VN')})</span>
        `;
        lbl.querySelector('input').addEventListener('change', (e) => {
            if (e.target.checked) {
                lbl.classList.add('checked');
                if (!floorSelection.selectedFloors.includes(f))
                    floorSelection.selectedFloors.push(f);
            } else {
                lbl.classList.remove('checked');
                floorSelection.selectedFloors =
                    floorSelection.selectedFloors.filter(x => x !== f);
            }
        });
        body.appendChild(lbl);
    }
    group.appendChild(body);
    content.appendChild(group);

    document.getElementById('floorSelectOverlay').classList.add('show');
    document.getElementById('floorSelectPopup').classList.add('show');
}

function closeFloorSelect() {
    document.getElementById('floorSelectOverlay').classList.remove('show');
    document.getElementById('floorSelectPopup').classList.remove('show');
}

function selectAllFloors() {
    document.querySelectorAll('#floorSelectContent .floor-check').forEach(lbl => {
        const cb = lbl.querySelector('input');
        cb.checked = true;
        lbl.classList.add('checked');
    });
    const cfg = RACK_CONFIG[floorSelection.zone];
    floorSelection.selectedFloors = Array.from({ length: cfg.floors }, (_, i) => i + 1);
}

function deselectAllFloors() {
    document.querySelectorAll('#floorSelectContent .floor-check').forEach(lbl => {
        const cb = lbl.querySelector('input');
        cb.checked = false;
        lbl.classList.remove('checked');
    });
    floorSelection.selectedFloors = [];
}

function confirmFloorSelection() {
    const { zone, rack, selectedFloors } = floorSelection;
    const cfg = RACK_CONFIG[zone];

    const floors = selectedFloors.length > 0
        ? selectedFloors
        : Array.from({ length: cfg.floors }, (_, i) => i + 1);

    closeFloorSelect();
    openMultiLocationDetail(rack, floors);
}

// ==========================================
// MỞ CHI TIẾT 1 VỊ TRÍ (đọc từ cache)
// ==========================================
async function openLocationDetail(locId) {
    const overlay = document.getElementById('popupOverlay');
    const popup = document.getElementById('zonePopup');
    const title = document.getElementById('popupTitle');
    const content = document.getElementById('popupContent');

    title.textContent = `📦 Tồn kho: ${locId}`;
    overlay.classList.add('show');
    popup.classList.add('show');

    // ⭐ Đọc từ cache thay vì gọi C#
    const items = locationDetailCache[locId] || [];

    if (items.length === 0) {
        content.innerHTML = `<p style="padding:12px;color:#94a3b8;">— Không có hàng trong vị trí này —</p>`;
        return;
    }
    content.innerHTML = renderLocationStockTable(items);
}

// ==========================================
// MỞ CHI TIẾT NHIỀU TẦNG (kệ A/B) — đọc từ cache
// ==========================================
async function openMultiLocationDetail(rack, floors) {
    const overlay = document.getElementById('popupOverlay');
    const popup = document.getElementById('zonePopup');
    const title = document.getElementById('popupTitle');
    const content = document.getElementById('popupContent');

    const locIds = floors.map(f => `${rack}-${f}`);
    title.textContent = `📦 Kệ ${rack} — ${floors.map(f => 'T' + f).join(', ')}`;
    overlay.classList.add('show');
    popup.classList.add('show');

    // ⭐ Đọc từ cache
    let html = '';
    locIds.forEach(locId => {
        const list = locationDetailCache[locId] || [];
        const total = list.reduce((s, x) => s + Number(x.quantity || 0), 0);
        html += `<div style="margin-bottom:14px;border-bottom:1px dashed #e2e8f0;padding-bottom:10px;">
            <h4 style="margin:0 0 6px 0;font-size:13px;color:#0f766e;">
                📍 ${locId} — ${total.toLocaleString('vi-VN')} đơn vị
            </h4>
            ${list.length ? renderLocationStockTable(list) : '<p style="color:#94a3b8;font-size:12px;">— Trống —</p>'}
        </div>`;
    });
    content.innerHTML = html;
}

// ==========================================
// RENDER BẢNG CHI TIẾT
// ==========================================
function renderLocationStockTable(items) {
    let html = `<table style="width:100%;border-collapse:collapse;font-size:12px;">
        <thead><tr style="background:#f1f5f9;">
            <th style="padding:6px;text-align:left;border-bottom:1px solid #cbd5e1;">Mã</th>
            <th style="padding:6px;text-align:left;border-bottom:1px solid #cbd5e1;">Tên hàng</th>
            <th style="padding:6px;text-align:left;border-bottom:1px solid #cbd5e1;">ĐVT</th>
            <th style="padding:6px;text-align:right;border-bottom:1px solid #cbd5e1;">SL</th>
            <th style="padding:6px;text-align:left;border-bottom:1px solid #cbd5e1;">Lô</th>
            <th style="padding:6px;text-align:left;border-bottom:1px solid #cbd5e1;">Ngày nhập</th>
        </tr></thead><tbody>`;
    items.forEach(it => {
        const d = it.receivedDate || '—';
        html += `<tr>
            <td style="padding:5px 6px;border-bottom:1px solid #f1f5f9;">${it.productID || ''}</td>
            <td style="padding:5px 6px;border-bottom:1px solid #f1f5f9;">${it.productName || ''}</td>
            <td style="padding:5px 6px;border-bottom:1px solid #f1f5f9;">${it.unit || ''}</td>
            <td style="padding:5px 6px;text-align:right;border-bottom:1px solid #f1f5f9;font-weight:600;">
                ${Number(it.quantity || 0).toLocaleString('vi-VN')}
            </td>
            <td style="padding:5px 6px;border-bottom:1px solid #f1f5f9;color:#64748b;">#${it.batchID || '—'}</td>
            <td style="padding:5px 6px;border-bottom:1px solid #f1f5f9;color:#64748b;">${d}</td>
        </tr>`;
    });
    html += `</tbody></table>`;
    return html;
}
// ==========================================
// ⭐ REFRESH SƠ ĐỒ KHO (xóa cache + load lại)
// ==========================================
async function refreshWarehouseMap() {
    // Xóa cache cũ
    locationStockCache = null;
    locationDetailCache = {};

    // Load lại từ đầu
    await renderWarehouseMap();

    console.log('🔄 Đã refresh sơ đồ kho');
}