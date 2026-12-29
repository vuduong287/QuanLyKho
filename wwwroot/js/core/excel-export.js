// =========================================================
// EXCEL EXPORT - Chuyên xử lý xuất file Excel
// =========================================================

// ==========================================
// CẤU HÌNH CÔNG TY (SỬA Ở ĐÂY)
// ==========================================
const CONG_TY = {
    ten: 'Công ty TNHH Kỹ Thuật Muro Việt Nam',
    diaChi1: 'LÔ 207, KHU CÔNG NGHIỆP AMATA, P. LONG BÌNH',
    diaChi2: 'THÀNH PHỐ ĐỒNG NAI',
    mst: '3600725250',
    dienThoai: '0251 3936 301',

};
// ==========================================
// HELPER: LÀM SẠCH GIÁ TRỊ CELL
// ExcelJS không chấp nhận undefined/null/NaN
// ==========================================
function _safeCellValue(val) {
    if (val === undefined || val === null) return '';
    if (typeof val === 'number' && !isFinite(val)) return '';
    return val;
}
const LOGO_BASE64 = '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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/2Q==';
// ==========================================
// HÀM CHÍNH: XUẤT PHIẾU GIAO HÀNG / NHẬP HÀNG
// ==========================================
async function exportDeliveryNote(data) {
    // data = {
    //   soPhieu, ngayGiao, loaiPhieu: 'xuat' | 'nhap',
    //   khachHang: { ten },   // receiver (xuất) hoặc supplierName (nhập)
    //   items: [{ maHang, dienGiai, soLuong, box, dvt, donGia, thanhTien, ghiChu }]
    // }

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('PhieuGiaoHang', {
        pageSetup: {
            paperSize: 9,
            orientation: 'portrait',
            fitToPage: true,
            fitToWidth: 1,
            fitToHeight: 0,
            margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
        }
    });

    // Cấu hình cột
    ws.columns = [
        { width: 5 },   // A: STT
        { width: 20 },  // B: Mã hàng
        { width: 30 },  // C: Diễn giải
        { width: 10 },  // D: Số lượng
        { width: 6 },   // E: Box
        { width: 8 },   // F: ĐVT
        { width: 10 },  // G: Đơn giá
        { width: 13 },  // H: Thành tiền
        { width: 12 }   // I: Ghi chú
    ];

    // Logo
    _insertLogo(wb, ws);

    // Thông tin công ty
    _insertCompanyInfo(ws);

    // Tiêu đề phiếu
    _insertTitle(ws, data);

    // Khối khách hàng
    _insertCustomerBlock(ws, data);

    // Header bảng
    _insertTableHeader(ws);

    // Data rows
    let currentRow = _insertDataRows(ws, data.items);

    // Tổng cộng
    _insertTotalRow(ws, currentRow, data.items);
    currentRow++;

    // Ký tên
    _insertSignature(ws, currentRow + 3);

    // Lưu file
    await _saveWorkbook(wb, data);
}

// ==========================================
// HELPER: CHÈN LOGO
// ==========================================
function _insertLogo(wb, ws) {
    try {
        if (!LOGO_BASE64 || LOGO_BASE64 === 'PASTE_CHUỖI_BASE64_VÀO_ĐÂY') {
            console.warn('⚠️ Chưa paste base64 logo');
            return;
        }

        const binaryString = atob(LOGO_BASE64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }

        const logoId = wb.addImage({
            buffer: bytes.buffer,
            extension: 'png'
        });

        ws.addImage(logoId, {
            tl: { col: 0, row: 0 },
            ext: { width: 130, height: 55 }
        });

        console.log('✅ Đã chèn logo');
    } catch (ex) {
        console.warn('⚠️ Không chèn được logo:', ex.message);
    }
}

// ==========================================
// HELPER: THÔNG TIN CÔNG TY
// ==========================================
function _insertCompanyInfo(ws) {
    ws.mergeCells('C1:I1');
    ws.getCell('C1').value = CONG_TY.ten;
    ws.getCell('C1').font = { bold: true, size: 11 };

    ws.mergeCells('C2:I2');
    ws.getCell('C2').value = CONG_TY.diaChi1;
    ws.getCell('C2').font = { size: 10 };

    ws.mergeCells('C3:I3');
    ws.getCell('C3').value = CONG_TY.diaChi2;
    ws.getCell('C3').font = { size: 10 };

    ws.mergeCells('C4:D4');
    ws.getCell('C4').value = 'MST:';
    ws.getCell('C4').font = { size: 10, italic: true };
    ws.getCell('E4').value = CONG_TY.mst;

    ws.mergeCells('C5:D5');
    ws.getCell('C5').value = 'Điện thoại:';
    ws.getCell('C5').font = { size: 10, italic: true };
    ws.getCell('E5').value = CONG_TY.dienThoai;
}

// ==========================================
// HELPER: TIÊU ĐỀ
// ==========================================
function _insertTitle(ws, data) {
    const isNhap = data.loaiPhieu === 'nhap';
    const tieuDe = isNhap ? 'PHIẾU NHẬP HÀNG' : 'PHIẾU GIAO HÀNG';
    const tieuDeEn = isNhap ? 'IMPORT RECEIPT' : 'DELIVERY SHEET';

    ws.mergeCells('A6:F6');
    ws.getCell('A6').value = tieuDe;
    ws.getCell('A6').font = { bold: true, size: 18 };
    ws.getCell('A6').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(6).height = 28;

    ws.mergeCells('A7:F7');
    ws.getCell('A7').value = tieuDeEn;
    ws.getCell('A7').font = { italic: true, size: 11, color: { argb: 'FF555555' } };
    ws.getCell('A7').alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells('G6:I6');
    ws.getCell('G6').value = 'Số: ' + (data.soPhieu || '');
    ws.getCell('G6').font = { bold: true, size: 12 };
    ws.getCell('G6').alignment = { horizontal: 'right', vertical: 'middle' };
}

// ==========================================
// HELPER: KHỐI KHÁCH HÀNG
// ==========================================
function _insertCustomerBlock(ws, data) {
    ws.getRow(8).height = 22;
    ws.getRow(9).height = 22;
    ws.getRow(10).height = 22;
    ws.getRow(11).height = 22;

    // Viền khung
    for (let r = 8; r <= 11; r++) {
        for (let c = 1; c <= 9; c++) {
            const cell = ws.getCell(r, c);
            cell.border = {
                top: r === 8 ? { style: 'thin' } : undefined,
                bottom: r === 11 ? { style: 'thin' } : undefined,
                left: c === 1 ? { style: 'thin' } : undefined,
                right: c === 9 ? { style: 'thin' } : undefined
            };
        }
    }

    // Tên công ty
    ws.mergeCells('A8:B8');
    ws.getCell('A8').value = 'Tên công ty (customer):';
    ws.getCell('A8').font = { bold: true, size: 10 };
    ws.getCell('A8').alignment = { vertical: 'middle' };

    ws.mergeCells('C8:I8');
    ws.getCell('C8').value = data.khachHang?.ten || '';
    ws.getCell('C8').font = { bold: true, size: 11 };
    ws.getCell('C8').alignment = { vertical: 'middle', wrapText: true };

    // Địa chỉ (để trống)
    ws.mergeCells('A9:B10');
    ws.getCell('A9').value = 'Địa chỉ (Address):';
    ws.getCell('A9').font = { bold: true, size: 10 };
    ws.getCell('A9').alignment = { vertical: 'middle', wrapText: true };

    ws.mergeCells('C9:I10');
    ws.getCell('C9').value = '';
    ws.getCell('C9').alignment = { vertical: 'middle', wrapText: true };

    // Ngày giao hàng
    ws.mergeCells('A11:B11');
    ws.getCell('A11').value = 'Ngày giao hàng :';
    ws.getCell('A11').font = { bold: true, size: 10 };
    ws.getCell('A11').alignment = { vertical: 'middle' };

    ws.mergeCells('C11:I11');
    ws.getCell('C11').value = data.ngayGiao || '';
    ws.getCell('C11').font = { bold: true, size: 11 };
    ws.getCell('C11').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell('C11').fill = {
        type: 'pattern', pattern: 'solid',
        fgColor: { argb: 'FFFFFF00' }
    };
}

// ==========================================
// HELPER: HEADER BẢNG
// ==========================================
function _insertTableHeader(ws) {
    ws.getRow(12).height = 32;
    const headerData = [
        'STT', 'Mã hàng', 'Diễn giải', 'Số lượng\n(Quantity)', 'Box',
        'ĐVT\n(Unit)', 'Đơn giá\n(Price)', 'Thành tiền\n(Amount)', 'Ghi chú (Remark)'
    ];

    headerData.forEach((text, i) => {
        const cell = ws.getCell(12, i + 1);
        cell.value = text;
        cell.font = { bold: true, size: 10 };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = {
            top: { style: 'thin' }, bottom: { style: 'thin' },
            left: { style: 'thin' }, right: { style: 'thin' }
        };
    });
}

// ==========================================
// HELPER: DATA ROWS
// ==========================================
function _insertDataRows(ws, items) {
    let currentRow = 13;

    items.forEach((item, idx) => {
        ws.getRow(currentRow).height = 20;
        const cells = [
            idx + 1,
            item.maHang,
            item.dienGiai,
            item.soLuong,
            item.box || '',
            item.dvt || 'Cái/Chiếc',
            item.donGia,
            item.thanhTien,
            ''  
        ];

        cells.forEach((val, colIdx) => {
            const cell = ws.getCell(currentRow, colIdx + 1);
            cell.value = val;
            cell.font = { size: 10 };
            cell.border = {
                top: { style: 'thin' }, bottom: { style: 'thin' },
                left: { style: 'thin' }, right: { style: 'thin' }
            };

            if (colIdx === 0) cell.alignment = { horizontal: 'center' };
            else if (colIdx === 3) cell.alignment = { horizontal: 'right' };
            else if (colIdx === 4 || colIdx === 5) cell.alignment = { horizontal: 'center' };
            else if (colIdx === 6) {
                cell.alignment = { horizontal: 'right' };
                cell.numFmt = '#,##0.00';
            } else if (colIdx === 7) {
                cell.alignment = { horizontal: 'right' };
                cell.numFmt = '#,##0.00';
            }
        });

        currentRow++;
    });

    return currentRow;
}

// ==========================================
// HELPER: DÒNG TỔNG CỘNG
// ==========================================
function _insertTotalRow(ws, currentRow, items) {
    ws.getRow(currentRow).height = 24;

    ws.mergeCells(`A${currentRow}:C${currentRow}`);
    ws.getCell(`A${currentRow}`).value = 'TỔNG CỘNG';
    ws.getCell(`A${currentRow}`).font = { bold: true, size: 11 };
    ws.getCell(`A${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };

    ws.getCell(`D${currentRow}`).value = items.reduce((s, i) => s + i.soLuong, 0);
    ws.getCell(`D${currentRow}`).font = { bold: true, size: 11 };
    ws.getCell(`D${currentRow}`).alignment = { horizontal: 'right', vertical: 'middle' };

    ws.mergeCells(`E${currentRow}:G${currentRow}`);

    ws.getCell(`H${currentRow}`).value = items.reduce((s, i) => s + i.thanhTien, 0);
    ws.getCell(`H${currentRow}`).font = { bold: true, size: 11 };
    ws.getCell(`H${currentRow}`).numFmt = '#,##0.00';
    ws.getCell(`H${currentRow}`).alignment = { horizontal: 'right', vertical: 'middle' };

    for (let c = 1; c <= 9; c++) {
        ws.getCell(currentRow, c).border = {
            top: { style: 'medium' }, bottom: { style: 'double' },
            left: { style: 'thin' }, right: { style: 'thin' }
        };
    }
}

// ==========================================
// HELPER: KÝ TÊN
// ==========================================
function _insertSignature(ws, startRow) {
    let currentRow = startRow;

    ws.mergeCells(`A${currentRow}:C${currentRow}`);
    ws.getCell(`A${currentRow}`).value = 'Người lập phiếu';
    ws.getCell(`A${currentRow}`).font = { bold: true, size: 10 };
    ws.getCell(`A${currentRow}`).alignment = { horizontal: 'center' };

    ws.mergeCells(`G${currentRow}:I${currentRow}`);
    ws.getCell(`G${currentRow}`).value = 'Người nhận hàng';
    ws.getCell(`G${currentRow}`).font = { bold: true, size: 10 };
    ws.getCell(`G${currentRow}`).alignment = { horizontal: 'center' };

    currentRow += 3;

    ws.mergeCells(`A${currentRow}:C${currentRow}`);
    ws.getCell(`A${currentRow}`).value = '(Ký, họ tên)';
    ws.getCell(`A${currentRow}`).font = { italic: true, size: 9 };
    ws.getCell(`A${currentRow}`).alignment = { horizontal: 'center' };

    ws.mergeCells(`G${currentRow}:I${currentRow}`);
    ws.getCell(`G${currentRow}`).value = '(Ký, họ tên)';
    ws.getCell(`G${currentRow}`).font = { italic: true, size: 9 };
    ws.getCell(`G${currentRow}`).alignment = { horizontal: 'center' };
}

// ==========================================
// HELPER: LƯU FILE
// ==========================================
async function _saveWorkbook(wb, data) {
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;

    // ⭐ Xử lý prefix theo loại
    let prefix = 'PhieuGiaoHang';
    if (data.loaiPhieu === 'nhap') prefix = 'PhieuNhapHang';
    else if (data.loaiPhieu === 'batch') prefix = 'TonKhoTheoLo';
    else if (data.loaiPhieu === 'report') prefix = 'BaoCaoNXT';
    else if (data.loaiPhieu === 'count') prefix = 'KiemDem';
    else if (data.loaiPhieu === 'stocktake') prefix = 'PhieuKiemKe';

    a.download = `${prefix}_${data.soPhieu}_${_getNowForFilename()}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
}

// ==========================================
// HELPER: LẤY THỜI GIAN CHO FILENAME
// ==========================================
function _getNowForFilename() {
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}
// ==========================================
// XUẤT TỒN KHO THEO LÔ
// ==========================================
async function exportProductBatchReport(data) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('TonKhoTheoLo', {
        pageSetup: {
            paperSize: 9,
            orientation: 'portrait',
            fitToPage: true,
            fitToWidth: 1,
            fitToHeight: 0,
            margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
        }
    });

    // Cấu hình cột
    ws.columns = [
        { width: 5 },   // A: STT
        { width: 10 },  // B: Mã lô
        { width: 12 },  // C: Vị trí
        { width: 12 },  // D: SL nhập
        { width: 12 },  // E: Còn lại
        { width: 12 },  // F: Đơn giá
        { width: 15 },  // G: Ngày nhập
        { width: 15 }   // H: Phiếu nhập
    ];

    // Logo
    _insertLogo(wb, ws);

    // Thông tin công ty
    _insertCompanyInfoBatch(ws);

    // Tiêu đề
    ws.mergeCells('A6:H6');
    ws.getCell('A6').value = 'BÁO CÁO TỒN KHO THEO LÔ';
    ws.getCell('A6').font = { bold: true, size: 16, color: { argb: 'FF0F766E' } };
    ws.getCell('A6').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(6).height = 28;

    ws.mergeCells('A7:H7');
    ws.getCell('A7').value = `Mã hàng: ${data.productID}`;
    ws.getCell('A7').font = { italic: true, size: 11 };
    ws.getCell('A7').alignment = { horizontal: 'center' };

    // Thông tin sản phẩm
    ws.mergeCells('A9:D9');
    ws.getCell('A9').value = 'Tên hàng:';
    ws.getCell('A9').font = { bold: true, size: 10 };
    ws.mergeCells('E9:H9');
    ws.getCell('E9').value = data.product.productName || '';
    ws.getCell('E9').font = { size: 11 };

    ws.mergeCells('A10:D10');
    ws.getCell('A10').value = 'Loại:';
    ws.getCell('A10').font = { bold: true, size: 10 };
    ws.mergeCells('E10:H10');
    ws.getCell('E10').value = data.product.categoryID || '';
    ws.getCell('E10').font = { size: 11 };

    ws.mergeCells('A11:D11');
    ws.getCell('A11').value = 'ĐVT:';
    ws.getCell('A11').font = { bold: true, size: 10 };
    ws.mergeCells('E11:H11');
    ws.getCell('E11').value = data.product.unit || '';
    ws.getCell('E11').font = { size: 11 };

    ws.mergeCells('A12:D12');
    ws.getCell('A12').value = 'Vị trí:';
    ws.getCell('A12').font = { bold: true, size: 10 };
    ws.mergeCells('E12:H12');
    ws.getCell('E12').value = data.product.locationName || '—';
    ws.getCell('E12').font = { size: 11 };

    // Header bảng
    ws.getRow(14).height = 28;
    const headerData = ['STT', 'Mã lô', 'Vị trí', 'SL nhập', 'Còn lại', 'Đơn giá', 'Ngày nhập', 'Phiếu nhập'];
    headerData.forEach((text, i) => {
        const cell = ws.getCell(14, i + 1);
        cell.value = text;
        cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.fill = {
            type: 'pattern', pattern: 'solid',
            fgColor: { argb: 'FF0F766E' }
        };
        cell.border = {
            top: { style: 'thin' }, bottom: { style: 'thin' },
            left: { style: 'thin' }, right: { style: 'thin' }
        };
    });

    // Data rows
    let currentRow = 15;
    data.batches.forEach((batch, idx) => {
        ws.getRow(currentRow).height = 20;
        const cells = [
            idx + 1,
            '#' + batch.batchID,
            batch.locationName || batch.locationID || '',
            batch.originalQuantity,
            batch.remainingQuantity,
            Number(batch.unitPrice || 0),
            batch.receivedDate,
            batch.receiptID
        ];

        cells.forEach((val, colIdx) => {
            const cell = ws.getCell(currentRow, colIdx + 1);
            cell.value = val;
            cell.font = { size: 10 };
            cell.border = {
                top: { style: 'thin' }, bottom: { style: 'thin' },
                left: { style: 'thin' }, right: { style: 'thin' }
            };

            if (colIdx === 0 || colIdx === 1 || colIdx === 2) {
                cell.alignment = { horizontal: 'center' };
            } else if (colIdx === 3 || colIdx === 4) {
                cell.alignment = { horizontal: 'right' };
            } else if (colIdx === 5) {
                cell.alignment = { horizontal: 'right' };
                cell.numFmt = '#,##0.00';
            } else if (colIdx === 6 || colIdx === 7) {
                cell.alignment = { horizontal: 'center' };
            }
        });

        currentRow++;
    });

    // Dòng tổng
    ws.getRow(currentRow).height = 24;
    ws.mergeCells(`A${currentRow}:C${currentRow}`);
    ws.getCell(`A${currentRow}`).value = 'TỔNG CỘNG';
    ws.getCell(`A${currentRow}`).font = { bold: true, size: 11 };
    ws.getCell(`A${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };

    ws.getCell(`D${currentRow}`).value = data.totalOriginal;
    ws.getCell(`D${currentRow}`).font = { bold: true, size: 11 };
    ws.getCell(`D${currentRow}`).alignment = { horizontal: 'right' };

    ws.getCell(`E${currentRow}`).value = data.totalRemaining;
    ws.getCell(`E${currentRow}`).font = { bold: true, size: 11, color: { argb: 'FF059669' } };
    ws.getCell(`E${currentRow}`).alignment = { horizontal: 'right' };

    for (let c = 1; c <= 8; c++) {
        ws.getCell(currentRow, c).border = {
            top: { style: 'medium' }, bottom: { style: 'double' },
            left: { style: 'thin' }, right: { style: 'thin' }
        };
    }

    // Xuất file
    await _saveWorkbook(wb, {
        soPhieu: data.productID,
        loaiPhieu: 'batch'
    });
}

// Helper: thông tin công ty cho báo cáo lô
function _insertCompanyInfoBatch(ws) {
    ws.mergeCells('C1:H1');
    ws.getCell('C1').value = CONG_TY.ten;
    ws.getCell('C1').font = { bold: true, size: 11 };

    ws.mergeCells('C2:H2');
    ws.getCell('C2').value = CONG_TY.diaChi1;
    ws.getCell('C2').font = { size: 10 };

    ws.mergeCells('C3:H3');
    ws.getCell('C3').value = CONG_TY.diaChi2;
    ws.getCell('C3').font = { size: 10 };

    ws.mergeCells('C4:D4');
    ws.getCell('C4').value = 'MST:';
    ws.getCell('C4').font = { size: 10, italic: true };
    ws.getCell('E4').value = CONG_TY.mst;

    ws.mergeCells('C5:D5');
    ws.getCell('C5').value = 'Điện thoại:';
    ws.getCell('C5').font = { size: 10, italic: true };
    ws.getCell('E5').value = CONG_TY.dienThoai;
}
// ==========================================
// XUẤT BÁO CÁO NHẬP - XUẤT - TỒN
// ==========================================
async function exportNXTReport(data) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('BaoCaoNXT', {
        pageSetup: {
            paperSize: 9,
            orientation: 'landscape',    // ⭐ Ngang vì nhiều cột
            fitToPage: true,
            fitToWidth: 1,
            fitToHeight: 0
        }
    });

    // Cột: STT, Mã, Tên, ĐVT, Loại, Vị trí, Tồn đầu, Nhập, Xuất, Tồn cuối
    ws.columns = [
        { width: 5 },   // A: STT
        { width: 20 },  // B: Mã hàng
        { width: 28 },  // C: Tên hàng
        { width: 8 },   // D: ĐVT
        { width: 12 },  // E: Loại
        { width: 12 },  // F: Vị trí
        { width: 12 },  // G: Tồn đầu
        { width: 12 },  // H: Tổng nhập
        { width: 12 },  // I: Tổng xuất
        { width: 12 }   // J: Tồn cuối
    ];

    // Logo + thông tin công ty
    _insertLogo(wb, ws);

    ws.mergeCells('C1:J1');
    ws.getCell('C1').value = CONG_TY.ten;
    ws.getCell('C1').font = { bold: true, size: 11 };

    ws.mergeCells('C2:J2');
    ws.getCell('C2').value = CONG_TY.diaChi1;
    ws.getCell('C2').font = { size: 10 };

    ws.mergeCells('C3:J3');
    ws.getCell('C3').value = CONG_TY.diaChi2;
    ws.getCell('C3').font = { size: 10 };

    // Tiêu đề
    ws.mergeCells('A5:J5');
    ws.getCell('A5').value = 'BÁO CÁO NHẬP - XUẤT - TỒN';
    ws.getCell('A5').font = { bold: true, size: 16, color: { argb: 'FF0F766E' } };
    ws.getCell('A5').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(5).height = 28;

    ws.mergeCells('A6:J6');
    ws.getCell('A6').value = `Từ ngày: ${data.fromDate || '...'}  -  Đến ngày: ${data.toDate || '...'}`;
    ws.getCell('A6').font = { italic: true, size: 11 };
    ws.getCell('A6').alignment = { horizontal: 'center' };

    // Header bảng
    ws.getRow(8).height = 28;
    const headerData = ['STT', 'Mã hàng', 'Tên hàng', 'ĐVT', 'Loại', 'Vị trí', 'Tồn đầu', 'Tổng nhập', 'Tổng xuất', 'Tồn cuối'];
    headerData.forEach((text, i) => {
        const cell = ws.getCell(8, i + 1);
        cell.value = text;
        cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.fill = {
            type: 'pattern', pattern: 'solid',
            fgColor: { argb: 'FF0F766E' }
        };
        cell.border = {
            top: { style: 'thin' }, bottom: { style: 'thin' },
            left: { style: 'thin' }, right: { style: 'thin' }
        };
    });

    // Data rows
    let currentRow = 9;
    data.items.forEach((item, idx) => {
        const cells = [
            idx + 1,
            item.productID,
            item.productName,
            item.unit,
            item.categoryName || '',    // ⭐ SỬA
            item.locationName || '',
            item.openingQty || 0,        // ⭐ SỬA
            item.importQty || 0,         // ⭐ SỬA
            item.exportQty || 0,         // ⭐ SỬA
            item.closingQty || 0         // ⭐ SỬA
        ];

        cells.forEach((val, colIdx) => {
            const cell = ws.getCell(currentRow, colIdx + 1);
            cell.value = val;
            cell.font = { size: 10 };
            cell.border = {
                top: { style: 'thin' }, bottom: { style: 'thin' },
                left: { style: 'thin' }, right: { style: 'thin' }
            };

            if (colIdx === 0) cell.alignment = { horizontal: 'center' };
            else if (colIdx >= 6) {
                cell.alignment = { horizontal: 'right' };
                cell.numFmt = '#,##0';
            } else if (colIdx === 3 || colIdx === 4) {
                cell.alignment = { horizontal: 'center' };
            }
        });

        currentRow++;
    });

    // Xuất file
    await _saveWorkbook(wb, {
        soPhieu: `${data.fromDate}_${data.toDate}`.replace(/[\/:]/g, '-'),
        loaiPhieu: 'report'
    });
}

// ==========================================
// XUẤT PHIẾU KIỂM KÊ / KIỂM ĐẾM
// ==========================================
async function exportStocktakeReport(data) {
    const isCount = data.loai === 'count';

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('KiemKe');
    // Không cấu hình pageSetup

    ws.columns = [
        { width: 5 },   // A: STT
        { width: 20 },  // B: Mã hàng
        { width: 25 },  // C: Tên hàng
        { width: 14 },  // D: Vị trí
        { width: 10 },  // E: Tồn HT
        { width: 10 },  // F: Thực tế
        { width: 10 },  // G: Chênh lệch
        { width: 14 }   // H: Trạng thái
    ];

    // Logo
    _insertLogo(wb, ws);

    // Thông tin công ty
    ws.mergeCells('C1:H1');
    ws.getCell('C1').value = CONG_TY.ten;
    ws.getCell('C1').font = { bold: true, size: 11 };

    ws.mergeCells('C2:H2');
    ws.getCell('C2').value = CONG_TY.diaChi1;
    ws.getCell('C2').font = { size: 10 };

    ws.mergeCells('C3:H3');
    ws.getCell('C3').value = CONG_TY.diaChi2;
    ws.getCell('C3').font = { size: 10 };

    ws.mergeCells('C4:D4');
    ws.getCell('C4').value = 'MST:';
    ws.getCell('C4').font = { size: 10, italic: true };
    ws.getCell('E4').value = CONG_TY.mst;

    ws.mergeCells('C5:D5');
    ws.getCell('C5').value = 'Điện thoại:';
    ws.getCell('C5').font = { size: 10, italic: true };
    ws.getCell('E5').value = CONG_TY.dienThoai;

    // Tiêu đề
    ws.mergeCells('A6:H6');
    ws.getCell('A6').value = isCount ? 'DANH SÁCH KIỂM ĐẾM' : 'PHIẾU KIỂM KÊ KHO';
    ws.getCell('A6').font = { bold: true, size: 16, color: { argb: 'FF0F766E' } };
    ws.getCell('A6').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(6).height = 28;

    ws.mergeCells('A7:H7');
    ws.getCell('A7').value = `Số phiếu: ${data.soPhieu || ''}`;
    ws.getCell('A7').font = { bold: true, size: 12 };
    ws.getCell('A7').alignment = { horizontal: 'center' };
    ws.getRow(7).height = 22;

    // Thông tin phiếu
    ws.mergeCells('A9:D9');
    ws.getCell('A9').value = 'Ngày kiểm kê:';
    ws.getCell('A9').font = { bold: true, size: 10 };
    ws.mergeCells('E9:H9');
    ws.getCell('E9').value = _safeCellValue(data.ngay);
    ws.getCell('E9').font = { size: 11 };

    ws.mergeCells('A10:D10');
    ws.getCell('A10').value = 'Người lập:';
    ws.getCell('A10').font = { bold: true, size: 10 };
    ws.mergeCells('E10:H10');
    ws.getCell('E10').value = _safeCellValue(data.nguoiLap);
    ws.getCell('E10').font = { size: 11 };

    ws.mergeCells('A11:D11');
    ws.getCell('A11').value = 'Phạm vi:';
    ws.getCell('A11').font = { bold: true, size: 10 };
    ws.mergeCells('E11:H11');
    ws.getCell('E11').value = _safeCellValue(data.scope);
    ws.getCell('E11').font = { size: 11 };

    ws.mergeCells('A12:D12');
    ws.getCell('A12').value = 'Trạng thái:';
    ws.getCell('A12').font = { bold: true, size: 10 };
    ws.mergeCells('E12:H12');
    ws.getCell('E12').value = _safeCellValue(data.trangThai);
    ws.getCell('E12').font = { size: 11 };

    ws.mergeCells('A13:D13');
    ws.getCell('A13').value = 'Số mặt hàng:';
    ws.getCell('A13').font = { bold: true, size: 10 };
    ws.mergeCells('E13:H13');
    ws.getCell('E13').value = (data.items || []).length;
    ws.getCell('E13').alignment = {
        horizontal: 'left',      // ⭐ CĂN TRÁI
        vertical: 'middle'
    };

    // Header bảng
    ws.getRow(15).height = 28;
    const headerData = ['STT', 'Mã hàng', 'Tên hàng', 'Vị trí', 'Tồn HT', 'Thực tế', 'Chênh lệch', 'Trạng thái'];
    headerData.forEach((text, i) => {
        const cell = ws.getCell(15, i + 1);
        cell.value = text;
        cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
        cell.border = {
            top: { style: 'thin' }, bottom: { style: 'thin' },
            left: { style: 'thin' }, right: { style: 'thin' }
        };
    });

    // ⭐⭐⭐ ĐÂY LÀ CHỖ CÓ `const cells = [...]` ⭐⭐⭐
    let currentRow = 16;
    (data.items || []).forEach((item, idx) => {
        ws.getRow(currentRow).height = 20;

        const cells = [
            idx + 1,
            item.maHang || '',
            item.tenHang || '',
            item.viTri || '',
            item.tonHT ?? 0,
            (item.thucTe !== null && item.thucTe !== undefined) ? item.thucTe : '',
            (item.chenhLech !== null && item.chenhLech !== undefined) ? item.chenhLech : '',
            item.trangThai || ''
        ];

        cells.forEach((val, colIdx) => {
            const cell = ws.getCell(currentRow, colIdx + 1);
            cell.value = val;
            cell.font = { size: 10 };
            cell.border = {
                top: { style: 'thin' }, bottom: { style: 'thin' },
                left: { style: 'thin' }, right: { style: 'thin' }
            };

            if (colIdx === 0 || colIdx === 7) {
                cell.alignment = { horizontal: 'center' };
            } else if (colIdx === 4 || colIdx === 5 || colIdx === 6) {
                cell.alignment = { horizontal: 'right' };
                if (typeof val === 'number') cell.numFmt = '#,##0';
            }
        });

        // Tô màu chênh lệch
        if (typeof item.chenhLech === 'number' && item.chenhLech !== 0) {
            const diffCell = ws.getCell(currentRow, 7);
            diffCell.font = {
                size: 10, bold: true,
                color: { argb: item.chenhLech > 0 ? 'FF059669' : 'FFDC2626' }
            };
        }

        currentRow++;
    });

    // Dòng tổng
    const diffCount = (data.items || []).filter(x =>
        typeof x.chenhLech === 'number' && x.chenhLech !== 0
    ).length;

    ws.getRow(currentRow).height = 24;
    ws.mergeCells(`A${currentRow}:D${currentRow}`);
    ws.getCell(`A${currentRow}`).value = 'TỔNG CỘNG';
    ws.getCell(`A${currentRow}`).font = { bold: true, size: 11 };
    ws.getCell(`A${currentRow}`).alignment = { horizontal: 'center', vertical: 'middle' };

    ws.getCell(`E${currentRow}`).value = (data.items || []).length + ' mặt hàng';
    ws.getCell(`E${currentRow}`).font = { bold: true, size: 11 };
    ws.getCell(`E${currentRow}`).alignment = { horizontal: 'right' };

    ws.mergeCells(`F${currentRow}:G${currentRow}`);
    ws.getCell(`F${currentRow}`).value = diffCount + ' chênh lệch';
    ws.getCell(`F${currentRow}`).font = {
        bold: true, size: 11,
        color: { argb: diffCount > 0 ? 'FFDC2626' : 'FF059669' }
    };
    ws.getCell(`F${currentRow}`).alignment = { horizontal: 'right' };

    for (let c = 1; c <= 8; c++) {
        ws.getCell(currentRow, c).border = {
            top: { style: 'medium' }, bottom: { style: 'double' },
            left: { style: 'thin' }, right: { style: 'thin' }
        };
    }

    // Ký tên
    currentRow += 3;

    ws.mergeCells(`A${currentRow}:C${currentRow}`);
    ws.getCell(`A${currentRow}`).value = 'Người kiểm kê';
    ws.getCell(`A${currentRow}`).font = { bold: true, size: 10 };
    ws.getCell(`A${currentRow}`).alignment = { horizontal: 'center' };

    ws.mergeCells(`F${currentRow}:H${currentRow}`);
    ws.getCell(`F${currentRow}`).value = 'Người xác nhận';
    ws.getCell(`F${currentRow}`).font = { bold: true, size: 10 };
    ws.getCell(`F${currentRow}`).alignment = { horizontal: 'center' };

    currentRow += 3;

    ws.mergeCells(`A${currentRow}:C${currentRow}`);
    ws.getCell(`A${currentRow}`).value = '(Ký, họ tên)';
    ws.getCell(`A${currentRow}`).font = { italic: true, size: 9 };
    ws.getCell(`A${currentRow}`).alignment = { horizontal: 'center' };

    ws.mergeCells(`F${currentRow}:H${currentRow}`);
    ws.getCell(`F${currentRow}`).value = '(Ký, họ tên)';
    ws.getCell(`F${currentRow}`).font = { italic: true, size: 9 };
    ws.getCell(`F${currentRow}`).alignment = { horizontal: 'center' };

    // Lưu file
    await _saveWorkbook(wb, {
        soPhieu: data.soPhieu,
        loaiPhieu: isCount ? 'count' : 'stocktake'
    });
}