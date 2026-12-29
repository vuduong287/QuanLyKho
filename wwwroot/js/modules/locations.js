// ==========================================
// QUẢN LÝ VỊ TRÍ
// ==========================================

let locationsList = [];
let filteredLocations = [];
let editingLocationID = null;

async function loadLocations() {
    try {
        const data = await chrome.webview.hostObjects.LocationService.GetLocations();
        locationsList = JSON.parse(data);
        filteredLocations = [...locationsList];
        renderLocationTable(filteredLocations);
    } catch (ex) {
        console.error('Lỗi tải danh sách vị trí:', ex);
        alert('❌ Lỗi tải danh sách vị trí: ' + ex.message);
    }
}

function filterLocations() {
    const khu = document.getElementById('locationFilter').value;
    const keyword = document.getElementById('searchLocation').value.trim().toLowerCase();

    filteredLocations = locationsList.filter(loc => {
        if (khu !== 'all') {
            const locKhu = loc.locationID.charAt(0);
            if (locKhu !== khu) return false;
        }
        if (keyword) {
            return loc.locationID.toLowerCase().includes(keyword) ||
                loc.locationName.toLowerCase().includes(keyword) ||
                (loc.description || '').toLowerCase().includes(keyword);
        }
        return true;
    });

    renderLocationTable(filteredLocations);
}

function renderLocationTable(locations) {
    const tbody = document.getElementById('locationTableBody');
    const countEl = document.getElementById('locationCount');
    tbody.innerHTML = '';

    if (countEl) countEl.textContent = `📊 ${locations.length} vị trí`;

    if (!locations || locations.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#94a3b8;">Không tìm thấy vị trí nào</td></tr>';
        return;
    }

    const isAdmin = currentUser && currentUser.isAdmin;

    locations.forEach(loc => {
        const tr = document.createElement('tr');
        const khu = loc.locationID.charAt(0);
        let bgColor = '';
        switch (khu) {
            case 'A': bgColor = 'rgba(168,216,234,0.35)'; break;
            case 'B': bgColor = 'rgba(181,230,195,0.35)'; break;
            case 'C': bgColor = 'rgba(250,214,179,0.35)'; break;
            case 'D': bgColor = 'rgba(212,184,217,0.35)'; break;
            case 'E': bgColor = 'rgba(245,183,183,0.35)'; break;
            case 'F': bgColor = 'rgba(248,200,240,0.35)'; break;
            default: bgColor = 'transparent';
        }
        tr.style.backgroundColor = bgColor;

        tr.innerHTML = `
            <td><b>${loc.locationID}</b></td>
            <td>${loc.locationName}</td>
            <td style="max-width:300px;word-wrap:break-word;">${loc.description || ''}</td>
            <td>
                <button onclick="openEditLocation('${loc.locationID}')" style="padding:3px 12px;border:1px solid #b5d8d6;border-radius:4px;background:#b5d8d6;color:#2d3a5e;cursor:pointer;font-size:11px;font-weight:600;${isAdmin ? '' : 'display:none;'}">
                    ✏️ Sửa
                </button>
            </td>`;
        tbody.appendChild(tr);
    });

    const actionsHeader = document.getElementById('locationActionsHeader');
    if (isAdmin) {
        actionsHeader.style.display = 'table-cell';
    } else {
        actionsHeader.style.display = 'none';
    }
}

function openEditLocation(locationID) {
    if (!currentUser || !currentUser.isAdmin) {
        alert('Bạn không có quyền chỉnh sửa.');
        return;
    }
    const loc = filteredLocations.find(l => l.locationID === locationID) ||
        locationsList.find(l => l.locationID === locationID);
    if (!loc) { alert('Không tìm thấy vị trí.'); return; }

    editingLocationID = locationID;
    document.getElementById('editLocationCode').value = loc.locationID;
    document.getElementById('editLocationName').value = loc.locationName;
    document.getElementById('editLocationDescText').value = loc.description || '';
    document.getElementById('editLocationError').style.display = 'none';
    document.getElementById('editLocationModal').classList.add('show');
}

function closeEditLocation() {
    document.getElementById('editLocationModal').classList.remove('show');
    editingLocationID = null;
}

async function saveLocationDescription() {
    const description = document.getElementById('editLocationDescText').value.trim();
    const errEl = document.getElementById('editLocationError');

    try {
        const result = await chrome.webview.hostObjects.LocationService.UpdateLocation(editingLocationID, description);
        if (result === 'success') {
            alert('✅ Cập nhật mô tả thành công!');
            closeEditLocation();
            loadLocations();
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