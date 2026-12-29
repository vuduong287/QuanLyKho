// ==========================================
// MAIN - FILE CHÍNH
// ==========================================

// ===== GÁN SỰ KIỆN =====
document.addEventListener('DOMContentLoaded', function () {
    initClock();

    // === TỒN KHO ===
    const searchInventory = document.getElementById('searchInventory');
    if (searchInventory) {
        searchInventory.addEventListener('input', debounce(filterInventory, 300));
    }
    const statusFilter = document.getElementById('stockStatusFilter');
    if (statusFilter) statusFilter.addEventListener('change', filterInventory);

    // === NHẬP KHO ===
    const receiptSearch = document.getElementById('searchReceipt');
    if (receiptSearch) {
        receiptSearch.addEventListener('input', debounce(searchReceipts, 500));
    }
    const receiptStatus = document.getElementById('receiptStatusFilter');
    if (receiptStatus) receiptStatus.addEventListener('change', loadFilteredReceipts);
    const fromDate = document.getElementById('receiptFromDate');
    const toDate = document.getElementById('receiptToDate');
    if (fromDate) fromDate.addEventListener('change', loadFilteredReceipts);
    if (toDate) toDate.addEventListener('change', loadFilteredReceipts);

    // === XUẤT KHO ===
    const issueSearch = document.getElementById('searchIssue');
    if (issueSearch) {
        issueSearch.addEventListener('input', debounce(loadFilteredIssues, 500));
    }
    const issueStatus = document.getElementById('issueStatusFilter');
    if (issueStatus) issueStatus.addEventListener('change', loadFilteredIssues);
    const issueFrom = document.getElementById('issueFromDate');
    const issueTo = document.getElementById('issueToDate');
    if (issueFrom) issueFrom.addEventListener('change', loadFilteredIssues);
    if (issueTo) issueTo.addEventListener('change', loadFilteredIssues);

    // === KIỂM KÊ ===
    const searchStocktake = document.getElementById('searchStocktake');
    if (searchStocktake) {
        searchStocktake.addEventListener('input', debounce(loadFilteredStocktakes, 300));
    }
    const stocktakeStatusFilter = document.getElementById('stocktakeStatusFilter');
    if (stocktakeStatusFilter) stocktakeStatusFilter.addEventListener('change', loadFilteredStocktakes);

    // === BÁO CÁO ===
    const reportTypeFilter = document.getElementById('reportTypeFilter');
    if (reportTypeFilter) {
        reportTypeFilter.addEventListener('change', () => {
            if (document.getElementById('reportFromDate').value &&
                document.getElementById('reportToDate').value) {
                loadReport();
            }
        });
    }
    try {
        renderWarehouseMap();
    } catch (ex) {
        console.error('❌ Lỗi render sơ đồ kho:', ex);
    }
    const reportCategoryFilter = document.getElementById('reportCategoryFilter');
    if (reportCategoryFilter) {
        reportCategoryFilter.addEventListener('change', () => {
            if (document.getElementById('reportFromDate').value &&
                document.getElementById('reportToDate').value) {
                loadReport();
            }
        });
    }
});