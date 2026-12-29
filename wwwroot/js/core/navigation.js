// ==========================================
// NAVIGATION - ĐIỀU HƯỚNG & CACHE
// ==========================================

// ===== CACHE CHO FORM KIỂM KÊ =====
let scopeCache = {
    locations: null,
    categories: null,
    products: null
};
let stocktakeCache = null;
let currentViewStocktakeID = null;
let currentStocktakeID = null;

// ===== BIẾN KIỂM TRA ĐÃ LOAD =====
let dataLoaded = {
    users: false,
    categories: false,
    locations: false,
    products: false,
    receipts: false,
    inventory: false,
    issues: false,
    stocktakes: false,
    report: false
};

// ===== RESET CACHE KHI ĐĂNG XUẤT =====
function resetDataLoaded() {
    dataLoaded = {
        users: false,
        categories: false,
        locations: false,
        products: false,
        receipts: false,
        inventory: false,
        issues: false,
        stocktakes: false,
        report: false
    };
}

// ==========================================
// ⭐ ĐÓNG TẤT CẢ FORM ĐANG MỞ KHI CHUYỂN TAB
// ==========================================
// ==========================================
// ⭐ ĐÓNG TẤT CẢ FORM ĐANG MỞ KHI CHUYỂN TAB
// ==========================================
function closeAllOpenForms() {
    // ----- Form Nhập kho -----
    const inForm = document.getElementById('in-form');
    const inList = document.getElementById('in-list');
    if (inForm && inForm.style.display !== 'none') {
        inForm.style.display = 'none';
        inForm.classList.remove('on');
        if (inList) inList.style.display = 'block';

        // ⭐ HIỆN LẠI NÚT TẠO PHIẾU NHẬP
        const btnIn = document.getElementById('btnShowReceiptForm');
        if (btnIn) btnIn.style.display = 'inline-block';

        if (typeof clearInForm === 'function') {
            try { clearInForm(); } catch (e) { console.warn('clearInForm:', e); }
        }
    }

    // ----- Form Xuất kho -----
    const outForm = document.getElementById('out-form');
    const outList = document.getElementById('out-list');
    if (outForm && outForm.style.display !== 'none') {
        outForm.style.display = 'none';
        outForm.classList.remove('on');
        if (outList) outList.style.display = 'block';

        // ⭐ HIỆN LẠI NÚT TẠO PHIẾU XUẤT
        const btnOut = document.getElementById('btnShowIssueForm');
        if (btnOut) btnOut.style.display = 'inline-block';

        if (typeof clearIssueForm === 'function') {
            try { clearIssueForm(); } catch (e) { console.warn('clearIssueForm:', e); }
        }
    }

    // ----- Form Kiểm kê -----
    const checkForm = document.getElementById('check-form');
    const checkList = document.getElementById('check-list');
    if (checkForm && checkForm.style.display !== 'none') {
        checkForm.style.display = 'none';
        checkForm.classList.remove('on');
        if (checkList) checkList.style.display = 'block';

        // ⭐ HIỆN LẠI NÚT TẠO PHIẾU KIỂM KÊ
        const btnCheck = document.getElementById('btnShowStocktakeForm');
        if (btnCheck) btnCheck.style.display = 'inline-block';

        if (typeof clearStocktakeForm === 'function') {
            try { clearStocktakeForm(); } catch (e) { console.warn('clearStocktakeForm:', e); }
        }
    }

    // ----- Đóng các popup / modal phụ nếu đang mở -----
    try {
        if (typeof closeBatchPopup === 'function') closeBatchPopup();
        if (typeof closePopup === 'function') closePopup();
        if (typeof closeDetail === 'function') closeDetail();
        if (typeof closeFloorSelect === 'function') closeFloorSelect();
    } catch (e) { /* bỏ qua */ }
}

// ===== ĐIỀU HƯỚNG =====
function go(id, el) {
    // ⭐ Đóng tất cả form đang mở trước khi chuyển tab
    closeAllOpenForms();

    document.querySelectorAll('.page').forEach(x => x.classList.remove('on'));
    document.getElementById(id).classList.add('on');
    document.querySelectorAll('.nav').forEach(x => x.classList.remove('on'));
    if (el) el.classList.add('on');

    const titles = {
        dash: '🏢 Sơ đồ kho',
        inv: '📊 Tồn kho hiện tại',
        in: '📥 Nhập kho',
        out: '📤 Xuất kho',
        check: '📋 Kiểm kê',
        items: '📦 Hàng hóa',
        report: '📈 Báo cáo',
        users: '👥 Người dùng',
        categories: '🏷️ Loại hàng',
        locations: '📍  Vị trí kho'
    };
    document.getElementById('title').textContent = titles[id] || id;

    if (id === 'users' && !dataLoaded.users) { loadUserList(); dataLoaded.users = true; }
    if (id === 'categories' && !dataLoaded.categories) { loadCategories(); dataLoaded.categories = true; }
    if (id === 'locations' && !dataLoaded.locations) { loadLocations(); dataLoaded.locations = true; }
    if (id === 'items' && !dataLoaded.products) { loadProducts(); dataLoaded.products = true; }
    if (id === 'in' && !dataLoaded.receipts) { loadReceipts(); dataLoaded.receipts = true; }
    if (id === 'inv' && !dataLoaded.inventory) { loadInventorySummary(); dataLoaded.inventory = true; }
    if (id === 'out' && !dataLoaded.issues) { loadIssues(); dataLoaded.issues = true; }
    if (id === 'check' && !dataLoaded.stocktakes) { loadStocktakes(); dataLoaded.stocktakes = true; }
    if (id === 'report') {
        initReportDates();
        loadReportCategories();
    }

    // ⭐ Sơ đồ kho: refresh dữ liệu + auto scale
    if (id === 'dash') {
        if (typeof refreshWarehouseMap === 'function') {
            refreshWarehouseMap();
        }
        // Auto scale sau khi DOM render
        if (typeof autoScaleWarehouse === 'function') {
            requestAnimationFrame(() => {
                autoScaleWarehouse();
                setTimeout(autoScaleWarehouse, 150);
            });
        }
    }
}

// ===== FORM SHOW/HIDE =====

function showForm(type) {
    document.getElementById(type + '-list').style.display = 'none';
    document.getElementById(type + '-form').style.display = 'block';
    document.getElementById(type + '-form').classList.add('on');

    if (type === 'in') {
        // ⭐ Ẩn nút Tạo phiếu nhập
        document.getElementById('btnShowReceiptForm').style.display = 'none';

        // ⭐ Sử dụng hàm getLocalDateTimeString() thay vì toISOString()
        document.getElementById('receiptDate').value = getLocalDateTimeString();

        document.getElementById('receiptCreatedBy').value = currentUser?.fullName || 'Chưa đăng nhập';
        document.getElementById('receiptFormError').style.display = 'none';
        receiptItems = [];
        addReceiptRow();
        updateReceiptTotal();
    }
}

function hideForm(type) {
    document.getElementById(type + '-list').style.display = 'block';
    document.getElementById(type + '-form').style.display = 'none';
    document.getElementById(type + '-form').classList.remove('on');

    if (type === 'in') {
        // ⭐ Hiện lại nút Tạo phiếu nhập
        document.getElementById('btnShowReceiptForm').style.display = 'inline-block';
    }
}

// ===== DETAIL POPUP =====
function closeDetail() {
    document.getElementById('detailOverlay').classList.remove('show');
}

function closeBatchPopup() {
    document.getElementById('batchPopupOverlay').classList.remove('show');
    document.getElementById('batchPopup').classList.remove('show');
}

// ===== RELOAD TẤT CẢ BẢNG =====
async function reloadAllTables() {
    try {
        dataLoaded = {
            users: false, categories: false, locations: false, products: false,
            receipts: false, inventory: false, issues: false, stocktakes: false
        };

        stocktakeCache = null;
        if (typeof inventoryCache !== 'undefined') inventoryCache = null;
        if (typeof receiptCache !== 'undefined') receiptCache = null;
        if (typeof issueCache !== 'undefined') issueCache = null;
        scopeCache = { locations: null, categories: null, products: null };

        const currentPage = document.querySelector('.page.on');
        if (!currentPage) return;
        const pageId = currentPage.id;

        const tasks = [];
        switch (pageId) {
            case 'inv': tasks.push(loadInventorySummary()); break;
            case 'in': tasks.push(loadReceipts()); break;
            case 'out': tasks.push(loadIssues()); break;
            case 'check': tasks.push(loadStocktakes()); break;
            case 'items': tasks.push(loadProducts()); break;
            case 'locations': tasks.push(loadLocations()); break;
            case 'categories': tasks.push(loadCategories()); break;
            case 'users': tasks.push(loadUserList()); break;
            case 'report': tasks.push(loadReport()); break;
            case 'dash':
                tasks.push(loadInventorySummary());
                tasks.push(loadStocktakes());
                break;
        }
        await Promise.all(tasks);
    } catch (ex) {
        console.error('Lỗi reloadAllTables:', ex);
    }
}