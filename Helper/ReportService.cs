using System;
using System.Collections.Generic;
using Microsoft.Data.SqlClient;
using System.Runtime.InteropServices;
using System.Text.Json;
using QuanLyKho.Database;

namespace QuanLyKho.Services
{
    [ClassInterface(ClassInterfaceType.AutoDual)]
    [ComVisible(true)]
    public class ReportService
    {
        private readonly Form1 _form;

        public ReportService(Form1 form)
        {
            _form = form;
        }

        // ==========================================
        // 1. BÁO CÁO NHẬP - XUẤT - TỒN
        // ==========================================
        public string GetInventoryReport(string fromDate, string toDate, string categoryID)
        {
            try
            {
                DateTime from = DateTime.Parse(fromDate);
                DateTime to = DateTime.Parse(toDate).AddDays(1); // Bao gồm ngày cuối

                string query = @"
                    SELECT 
                        p.ProductID,
                        p.ProductName,
                        p.Unit,
                        c.CategoryName,
                        p.LocationID,
                        l.LocationName,
                        -- Tồn đầu kỳ: tổng nhập - tổng xuất TRƯỚC fromDate
                        ISNULL((
                            SELECT SUM(rd.Quantity)
                            FROM ReceiptDetails rd
                            INNER JOIN Receipts r ON rd.ReceiptID = r.ReceiptID
                            WHERE rd.ProductID = p.ProductID 
                                AND r.Status = 1 
                                AND r.ReceiptDate < @FromDate
                        ), 0) 
                        - ISNULL((
                            SELECT SUM(id.Quantity)
                            FROM IssueDetails id
                            INNER JOIN Issues i ON id.IssueID = i.IssueID
                            WHERE id.ProductID = p.ProductID 
                                AND i.Status = 1 
                                AND i.IssueDate < @FromDate
                        ), 0) AS OpeningQty,

                        -- Tổng nhập trong kỳ (số lượng)
                        ISNULL((
                            SELECT SUM(rd.Quantity)
                            FROM ReceiptDetails rd
                            INNER JOIN Receipts r ON rd.ReceiptID = r.ReceiptID
                            WHERE rd.ProductID = p.ProductID 
                                AND r.Status = 1 
                                AND r.ReceiptDate >= @FromDate 
                                AND r.ReceiptDate < @ToDate
                        ), 0) AS ImportQty,

                        -- Tổng xuất trong kỳ (số lượng)
                        ISNULL((
                            SELECT SUM(id.Quantity)
                            FROM IssueDetails id
                            INNER JOIN Issues i ON id.IssueID = i.IssueID
                            WHERE id.ProductID = p.ProductID 
                                AND i.Status = 1 
                                AND i.IssueDate >= @FromDate 
                                AND i.IssueDate < @ToDate
                        ), 0) AS ExportQty,

                        -- Tồn cuối kỳ = tồn hiện tại
                        ISNULL((
                            SELECT SUM(RemainingQuantity)
                            FROM InventoryBatch
                            WHERE ProductID = p.ProductID AND Status = 1
                        ), 0) AS ClosingQty
                    FROM Products p
                    LEFT JOIN ProductCategories c ON p.CategoryID = c.CategoryID
                    LEFT JOIN Locations l ON p.LocationID = l.LocationID
                    WHERE p.Status = 1";

                var parameters = new List<SqlParameter>
                {
                    new SqlParameter("@FromDate", from),
                    new SqlParameter("@ToDate", to)
                };

                if (!string.IsNullOrEmpty(categoryID) && categoryID != "all")
                {
                    query += " AND p.CategoryID = @CategoryID";
                    parameters.Add(new SqlParameter("@CategoryID", categoryID));
                }

                // ⭐ CHỈ HIỆN MẶT HÀNG CÓ PHÁT SINH NHẬP/XUẤT TRONG KỲ
                query += @"
                    AND (
                        EXISTS (
                            SELECT 1 FROM ReceiptDetails rd
                            INNER JOIN Receipts r ON rd.ReceiptID = r.ReceiptID
                            WHERE rd.ProductID = p.ProductID
                                AND r.Status = 1
                                AND r.ReceiptDate >= @FromDate
                                AND r.ReceiptDate < @ToDate
                        )
                        OR EXISTS (
                            SELECT 1 FROM IssueDetails id
                            INNER JOIN Issues i ON id.IssueID = i.IssueID
                            WHERE id.ProductID = p.ProductID
                                AND i.Status = 1
                                AND i.IssueDate >= @FromDate
                                AND i.IssueDate < @ToDate
                        )
                    )
                    ORDER BY p.ProductID";

                using (SqlConnection conn = Database.Database.GetConnection())
                {
                    conn.Open();
                    using (SqlCommand cmd = new SqlCommand(query, conn))
                    {
                        foreach (var p in parameters)
                            cmd.Parameters.Add(p);

                        using (SqlDataReader reader = cmd.ExecuteReader())
                        {
                            var list = new List<object>();
                            while (reader.Read())
                            {
                                list.Add(new
                                {
                                    productID = reader["ProductID"].ToString(),
                                    productName = reader["ProductName"].ToString(),
                                    unit = reader["Unit"].ToString(),
                                    categoryName = reader["CategoryName"]?.ToString() ?? "",
                                    locationID = reader["LocationID"]?.ToString() ?? "",
                                    locationName = reader["LocationName"]?.ToString() ?? "",
                                    openingQty = Convert.ToInt32(reader["OpeningQty"]),
                                    importQty = Convert.ToInt32(reader["ImportQty"]),
                                    exportQty = Convert.ToInt32(reader["ExportQty"]),
                                    closingQty = Convert.ToInt32(reader["ClosingQty"])
                                });
                            }
                            return JsonSerializer.Serialize(list);
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("ReportService.GetInventoryReport", ex);
                return $"error:{ex.Message}";
            }
        }

        // ==========================================
        // 2. LẤY DANH SÁCH LOẠI HÀNG CHO FILTER
        // ==========================================
        public string GetCategoriesForFilter()
        {
            string query = "SELECT CategoryID, CategoryName FROM ProductCategories ORDER BY CategoryName";
            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                using (SqlDataReader reader = cmd.ExecuteReader())
                {
                    var list = new List<object>();
                    while (reader.Read())
                    {
                        list.Add(new
                        {
                            categoryID = reader["CategoryID"].ToString(),
                            categoryName = reader["CategoryName"].ToString()
                        });
                    }
                    return JsonSerializer.Serialize(list);
                }
            }
        }

        // ==========================================
        // 3. BÁO CÁO TỔNG HỢP (SUMMARY)
        // ⭐ ĐÃ THÊM: TotalImportQty, TotalExportQty
        // ==========================================
        public string GetSummary(string fromDate, string toDate, string reportType)
        {
            try
            {
                DateTime from = DateTime.Parse(fromDate);
                DateTime to = DateTime.Parse(toDate).AddDays(1);

                string query = @"
                    SELECT 
                        (SELECT COUNT(*) FROM Products WHERE Status = 1) AS TotalProducts,
                        
                        (SELECT COUNT(*) FROM Receipts WHERE Status = 1 
                         AND ReceiptDate >= @FromDate AND ReceiptDate < @ToDate) AS TotalReceipts,
                        
                        (SELECT COUNT(*) FROM Issues WHERE Status = 1 
                         AND IssueDate >= @FromDate AND IssueDate < @ToDate) AS TotalIssues,
                        
                        -- ⭐ GIÁ TRỊ NHẬP (TIỀN)
                        (SELECT ISNULL(SUM(rd.Quantity * rd.UnitPrice), 0) 
                         FROM ReceiptDetails rd 
                         INNER JOIN Receipts r ON rd.ReceiptID = r.ReceiptID
                         WHERE r.Status = 1 
                           AND r.ReceiptDate >= @FromDate 
                           AND r.ReceiptDate < @ToDate) AS TotalImportValue,
                        
                        -- ⭐ GIÁ TRỊ XUẤT (TIỀN)
                        (SELECT ISNULL(SUM(id.TotalPrice), 0) 
                         FROM IssueDetails id 
                         INNER JOIN Issues i ON id.IssueID = i.IssueID
                         WHERE i.Status = 1 
                           AND i.IssueDate >= @FromDate 
                           AND i.IssueDate < @ToDate) AS TotalExportValue,
                        
                        -- ⭐ SỐ LƯỢNG NHẬP
                        (SELECT ISNULL(SUM(rd.Quantity), 0) 
                         FROM ReceiptDetails rd 
                         INNER JOIN Receipts r ON rd.ReceiptID = r.ReceiptID
                         WHERE r.Status = 1 
                           AND r.ReceiptDate >= @FromDate 
                           AND r.ReceiptDate < @ToDate) AS TotalImportQty,
                        
                        -- ⭐ SỐ LƯỢNG XUẤT
                        (SELECT ISNULL(SUM(id.Quantity), 0) 
                         FROM IssueDetails id 
                         INNER JOIN Issues i ON id.IssueID = i.IssueID
                         WHERE i.Status = 1 
                           AND i.IssueDate >= @FromDate 
                           AND i.IssueDate < @ToDate) AS TotalExportQty";

                using (SqlConnection conn = Database.Database.GetConnection())
                {
                    conn.Open();
                    using (SqlCommand cmd = new SqlCommand(query, conn))
                    {
                        cmd.Parameters.AddWithValue("@FromDate", from);
                        cmd.Parameters.AddWithValue("@ToDate", to);

                        using (SqlDataReader reader = cmd.ExecuteReader())
                        {
                            if (reader.Read())
                            {
                                var summary = new
                                {
                                    totalProducts = Convert.ToInt32(reader["TotalProducts"]),
                                    totalReceipts = Convert.ToInt32(reader["TotalReceipts"]),
                                    totalIssues = Convert.ToInt32(reader["TotalIssues"]),
                                    totalImportValue = Convert.ToDecimal(reader["TotalImportValue"]),
                                    totalExportValue = Convert.ToDecimal(reader["TotalExportValue"]),
                                    totalImportQty = Convert.ToInt32(reader["TotalImportQty"]),   // ⭐ MỚI
                                    totalExportQty = Convert.ToInt32(reader["TotalExportQty"]),   // ⭐ MỚI
                                    reportType = reportType
                                };
                                return JsonSerializer.Serialize(summary);
                            }
                            return "error:Không có dữ liệu";
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("ReportService.GetSummary", ex);
                return $"error:{ex.Message}";
            }
        }
    }
}