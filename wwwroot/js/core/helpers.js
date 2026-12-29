// ==========================================
// HELPERS - HÀM TIỆN ÍCH DÙNG CHUNG
// ==========================================

// ===== DEBOUNCE =====
function debounce(func, delay) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), delay);
    };
}

// ===== XUẤT EXCEL (CSV) =====
function exportToExcel(options) {
    const { filename, title, info, headers, rows } = options;

    let csv = '\uFEFF';
    csv += `"${title}"\n\n`;

    if (info && typeof info === 'object') {
        Object.entries(info).forEach(([key, value]) => {
            csv += `"${key}","${String(value ?? '')}"\n`;
        });
        csv += '\n';
    }

    csv += headers.map(h => `"${h}"`).join(',') + '\n';

    rows.forEach(row => {
        csv += row.map(cell => {
            const str = String(cell ?? '');
            if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                return '"' + str.replace(/"/g, '""') + '"';
            }
            return '"' + str + '"';
        }).join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// ===== FORMAT NGÀY GIỜ =====
function getNowForFilename() {
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
}

function getNowDisplay() {
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

// ===== CHẶN NHẬP SỐ ÂM =====
function validateNonNegative(input) {
    if (input.value !== '' && parseFloat(input.value) < 0) {
        input.value = 0;
    }
    if (input.value.startsWith('-')) {
        input.value = input.value.substring(1);
    }
}

function preventNegative(event) {
    if (event.key === '-' || event.key === 'e' || event.key === 'E' || event.key === '+') {
        event.preventDefault();
        return false;
    }
    return true;
}

// ===== POPUP NHỎ =====
function showPopup(title, content) {
    const overlay = document.getElementById('batchPopupOverlay');
    const popup = document.getElementById('batchPopup');
    const titleEl = document.getElementById('batchPopupTitle');
    const contentEl = document.getElementById('batchPopupContent');

    titleEl.textContent = title;
    contentEl.innerHTML = content;

    overlay.classList.add('show');
    popup.classList.add('show');
}

function closePopup() {
    document.getElementById('popupOverlay')?.classList.remove('show');
    document.getElementById('zonePopup')?.classList.remove('show');
}

// ===== ĐỒNG HỒ SỐ =====
function updateClock() {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const seconds = now.getSeconds().toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const year = now.getFullYear();

    const clockEl = document.getElementById('sidebarClock');
    const dateEl = document.getElementById('sidebarDate');

    if (clockEl) clockEl.innerHTML = `${hours}:${minutes}:<span class="clock-seconds">${seconds}</span>`;
    if (dateEl) dateEl.textContent = `${day}/${month}/${year}`;
}

function initClock() {
    updateClock();
    setInterval(updateClock, 1000);
}

// ===== ĐÓNG POPUP BẰNG ESC =====
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        closePopup();
        if (typeof closeDetail === 'function') closeDetail();
        if (typeof closeBatchPopup === 'function') closeBatchPopup();
        if (document.getElementById('loginOverlay')?.classList.contains('show')) {
            if (typeof hideLogin === 'function') hideLogin();
        }
    }
    if (e.key === 'Enter' && document.getElementById('loginOverlay')?.classList.contains('show')) {
        if (typeof doLogin === 'function') doLogin();
    }
});

// ===== TOGGLE SIDEBAR =====
function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}