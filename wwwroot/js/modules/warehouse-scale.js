// ==========================================
// AUTO SCALE SƠ ĐỒ KHO
// ==========================================

const WAREHOUSE_W = 1400;
const WAREHOUSE_H = 800;
let _scaleTimer = null;

function autoScaleWarehouse() {
    const wrapper = document.querySelector('.warehouse-scale-wrapper');
    const inner = document.getElementById('warehouseScaleInner');
    if (!wrapper || !inner) return;

    const availW = wrapper.clientWidth;
    const availH = wrapper.clientHeight;
    if (availW === 0 || availH === 0) return;

    // Cập nhật kích thước gốc theo breakpoint
    let baseW = WAREHOUSE_W, baseH = WAREHOUSE_H;
    if (window.innerWidth <= 500) { baseW = 900; baseH = 600; }
    else if (window.innerWidth <= 800) { baseW = 1100; baseH = 700; }

    const scaleX = availW / baseW;
    const scaleY = availH / baseH;
    const scale = Math.min(scaleX, scaleY);

    const finalScale = Math.max(0.35, Math.min(scale, 1.6));
    inner.style.transform = `scale(${finalScale})`;
}

function handleScaleResize() {
    clearTimeout(_scaleTimer);
    _scaleTimer = setTimeout(autoScaleWarehouse, 100);
}

window.addEventListener('resize', handleScaleResize);
window.addEventListener('orientationchange', handleScaleResize);

document.addEventListener('DOMContentLoaded', () => {
    requestAnimationFrame(() => {
        autoScaleWarehouse();
        setTimeout(autoScaleWarehouse, 200);
    });
});

window.autoScaleWarehouse = autoScaleWarehouse;