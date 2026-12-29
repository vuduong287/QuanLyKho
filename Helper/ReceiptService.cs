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
    public class ReceiptService
    {
        private readonly Form1 _form;

        public ReceiptService(Form1 form)
        {
            _form = form;
        }

        private bool IsCurrentUserAdmin()
        {
            return _form?.CurrentUser?.IsAdmin ?? false;
        }

        private string GetCurrentUser()
        {
            return _form?.CurrentUser?.UserID ?? "SYSTEM";
        }

        // ==========================================
        // 1. TẠO MÃ PHIẾU TỰ ĐỘNG
        // ==========================================
        private string GenerateReceiptCode()
        {
            string today = DateTime.Now.ToString("yyyyMMdd");
            string prefix = "PN";
            string query = @"
                SELECT ISNULL(MAX(CAST(SUBSTRING(ReceiptID, 11, 3) AS INT)), 0) + 1
                FROM Receipts 
                WHERE ReceiptID LIKE @Pattern";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@Pattern", $"{prefix}{today}%");
                    int count = (int)cmd.ExecuteScalar();
                    return $"{prefix}{today}{count:D3}";
                }
            }
        }

        // ==========================================
        // 2. LẤY DANH SÁCH SẢN PHẨM (CHO DROPDOWN)
        // ==========================================
        public string GetProductsForDropdown()
        {
            string query = @"
                SELECT ProductID, ProductName, LocationID, Unit
                FROM Products 
                WHERE Status = 1 
                ORDER BY ProductID";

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
                            productID = reader["ProductID"].ToString(),
                            productName = reader["ProductName"].ToString(),
                            locationID = reader["LocationID"]?.ToString() ?? "",
                            unit = reader["Unit"]?.ToString() ?? ""
                        });
                    }
                    return JsonSerializer.Serialize(list);
                }
            }
        }

        // ==========================================
        // 3. LẤY DANH SÁCH VỊ TRÍ (CHO DROPDOWN)
        // ==========================================
        public string GetLocationsForDropdown()
        {
            string query = "SELECT LocationID, LocationName FROM Locations ORDER BY LocationID";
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
                            locationID = reader["LocationID"].ToString(),
                            locationName = reader["LocationName"].ToString()
                        });
                    }
                    return JsonSerializer.Serialize(list);
                }
            }
        }

        // ==========================================
        // 4. LẤY DANH SÁCH PHIẾU NHẬP
        // ==========================================
        public string GetReceipts()
        {
            string query = @"
                SELECT 
                    r.ReceiptID,
                    r.ReceiptDate,
                    r.SupplierName,
                    u.FullName AS CreatedByName,
                    r.Status,
                    r.TotalPrice,
                    r.Notes,
                    r.CreatedDate,
                    r.ApprovedDate,
                    r.RejectReason,
                    (SELECT COUNT(*) FROM ReceiptDetails WHERE ReceiptID = r.ReceiptID) AS ItemCount
                FROM Receipts r
                LEFT JOIN Users u ON r.CreatedBy = u.UserID
                ORDER BY r.CreatedDate DESC";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                using (SqlDataReader reader = cmd.ExecuteReader())
                {
                    var list = new List<object>();
                    while (reader.Read())
                    {
                        int status = Convert.ToInt32(reader["Status"]);
                        string statusText = status == 0 ? "Chờ duyệt" :
                                            status == 1 ? "Đã duyệt" : "Từ chối";

                        list.Add(new
                        {
                            receiptID = reader["ReceiptID"].ToString(),
                            receiptDate = Convert.ToDateTime(reader["ReceiptDate"]).ToString("dd/MM/yyyy HH:mm"),
                            supplierName = reader["SupplierName"]?.ToString() ?? "",
                            createdByName = reader["CreatedByName"]?.ToString() ?? "",
                            status = status,
                            statusText = statusText,
                            totalPrice = Convert.ToDecimal(reader["TotalPrice"]),
                            itemCount = Convert.ToInt32(reader["ItemCount"]),
                            notes = reader["Notes"]?.ToString() ?? "",
                            createdDate = Convert.ToDateTime(reader["CreatedDate"]).ToString("dd/MM/yyyy HH:mm"),
                            approvedDate = reader["ApprovedDate"] != DBNull.Value ? Convert.ToDateTime(reader["ApprovedDate"]).ToString("dd/MM/yyyy HH:mm") : "",
                            rejectReason = reader["RejectReason"]?.ToString() ?? ""
                        });
                    }
                    return JsonSerializer.Serialize(list);
                }
            }
        }

        // ==========================================
        // 5. LẤY CHI TIẾT PHIẾU NHẬP
        // ==========================================
        public string GetReceiptDetail(string receiptID)
        {
            string query = @"
                SELECT 
                    rd.ReceiptDetailID,
                    rd.ProductID,
                    p.ProductName,
                    p.Unit,
                    rd.Quantity,
                    rd.UnitPrice,
                    rd.TotalPrice,
                    rd.Department,
                    rd.LocationID,
                    l.LocationName,
                    rd.Description
                FROM ReceiptDetails rd
                LEFT JOIN Products p ON rd.ProductID = p.ProductID
                LEFT JOIN Locations l ON rd.LocationID = l.LocationID
                WHERE rd.ReceiptID = @ReceiptID";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@ReceiptID", receiptID);
                    using (SqlDataReader reader = cmd.ExecuteReader())
                    {
                        var list = new List<object>();
                        while (reader.Read())
                        {
                            list.Add(new
                            {
                                receiptDetailID = Convert.ToInt32(reader["ReceiptDetailID"]),
                                productID = reader["ProductID"].ToString(),
                                productName = reader["ProductName"]?.ToString() ?? "",
                                unit = reader["Unit"]?.ToString() ?? "",
                                quantity = Convert.ToInt32(reader["Quantity"]),
                                unitPrice = Convert.ToDecimal(reader["UnitPrice"]),
                                totalPrice = Convert.ToDecimal(reader["TotalPrice"]),
                                department = reader["Department"]?.ToString() ?? "",
                                locationID = reader["LocationID"]?.ToString() ?? "",
                                locationName = reader["LocationName"]?.ToString() ?? "",
                                description = reader["Description"]?.ToString() ?? ""
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }

        // ==========================================
        // 6. TẠO PHIẾU NHẬP MỚI
        // ==========================================
        public string CreateReceipt(string receiptDate, string supplierName, string notes, string itemsJson)
        {
            if (!_form.CurrentUser.HasValue)
                return "error:Vui lòng đăng nhập";

            try
            {
                var items = JsonSerializer.Deserialize<List<ReceiptItem>>(itemsJson);
                if (items == null || items.Count == 0)
                    return "error:Vui lòng thêm ít nhất một mặt hàng";

                string receiptID = GenerateReceiptCode();
                string currentUser = GetCurrentUser();

                using (SqlConnection conn = Database.Database.GetConnection())
                {
                    conn.Open();
                    using (SqlTransaction transaction = conn.BeginTransaction())
                    {
                        try
                        {
                            // 1. INSERT phiếu nhập
                            string receiptQuery = @"
                                INSERT INTO Receipts (ReceiptID, ReceiptDate, SupplierName, CreatedBy, Status, Notes, CreatedDate)
                                VALUES (@ReceiptID, @ReceiptDate, @SupplierName, @CreatedBy, 0, @Notes, GETDATE())";

                            using (SqlCommand cmd = new SqlCommand(receiptQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@ReceiptID", receiptID);
                                cmd.Parameters.AddWithValue("@ReceiptDate", DateTime.Parse(receiptDate));
                                cmd.Parameters.AddWithValue("@SupplierName", string.IsNullOrEmpty(supplierName) ? (object)DBNull.Value : supplierName);
                                cmd.Parameters.AddWithValue("@CreatedBy", currentUser);
                                cmd.Parameters.AddWithValue("@Notes", string.IsNullOrEmpty(notes) ? (object)DBNull.Value : notes);
                                cmd.ExecuteNonQuery();
                            }

                            // 2. INSERT chi tiết phiếu nhập
                            decimal totalPrice = 0;
                            foreach (var item in items)
                            {
                                // Kiểm tra sản phẩm tồn tại
                                string checkProductQuery = "SELECT LocationID FROM Products WHERE ProductID = @ProductID";
                                string existingLocation = "";
                                using (SqlCommand cmd = new SqlCommand(checkProductQuery, conn, transaction))
                                {
                                    cmd.Parameters.AddWithValue("@ProductID", item.productID);
                                    object result = cmd.ExecuteScalar();
                                    if (result == null)
                                        throw new Exception($"Sản phẩm '{item.productID}' không tồn tại");
                                    existingLocation = result?.ToString() ?? "";
                                }

                                // Kiểm tra vị trí - nếu sản phẩm đã có vị trí thì bắt buộc dùng đúng
                                if (!string.IsNullOrEmpty(existingLocation))
                                {
                                    if (!string.IsNullOrEmpty(item.locationID) && item.locationID != existingLocation)
                                    {
                                        throw new Exception($"Sản phẩm '{item.productID}' đã được gán vị trí '{existingLocation}'. Không thể chọn vị trí khác.");
                                    }
                                    item.locationID = existingLocation;
                                }

                                decimal itemTotal = item.quantity * item.unitPrice;
                                totalPrice += itemTotal;

                                string detailQuery = @"
                                    INSERT INTO ReceiptDetails (ReceiptID, ProductID, Quantity, UnitPrice, TotalPrice, 
                                                               Department, LocationID, Description)
                                    VALUES (@ReceiptID, @ProductID, @Quantity, @UnitPrice, @TotalPrice,
                                            @Department, @LocationID, @Description)";

                                using (SqlCommand cmd = new SqlCommand(detailQuery, conn, transaction))
                                {
                                    cmd.Parameters.AddWithValue("@ReceiptID", receiptID);
                                    cmd.Parameters.AddWithValue("@ProductID", item.productID);
                                    cmd.Parameters.AddWithValue("@Quantity", item.quantity);
                                    cmd.Parameters.AddWithValue("@UnitPrice", item.unitPrice);
                                    cmd.Parameters.AddWithValue("@TotalPrice", itemTotal);
                                    cmd.Parameters.AddWithValue("@Department", string.IsNullOrEmpty(item.department) ? (object)DBNull.Value : item.department);
                                    cmd.Parameters.AddWithValue("@LocationID", string.IsNullOrEmpty(item.locationID) ? (object)DBNull.Value : item.locationID);
                                    cmd.Parameters.AddWithValue("@Description", string.IsNullOrEmpty(item.description) ? (object)DBNull.Value : item.description);
                                    cmd.ExecuteNonQuery();
                                }
                            }

                            // 3. Cập nhật tổng tiền phiếu
                            string updateTotalQuery = "UPDATE Receipts SET TotalPrice = @TotalPrice WHERE ReceiptID = @ReceiptID";
                            using (SqlCommand cmd = new SqlCommand(updateTotalQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@TotalPrice", totalPrice);
                                cmd.Parameters.AddWithValue("@ReceiptID", receiptID);
                                cmd.ExecuteNonQuery();
                            }

                            transaction.Commit();
                            return $"success:{receiptID}";
                        }
                        catch (Exception ex)
                        {
                            AppLogger.LogException("ReceiptService.CreateReceipt", ex);
                            transaction.Rollback();
                            return $"error:{ex.Message}";
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("ReceiptService.CreateReceipt", ex);
                return $"error:{ex.Message}";
            }
        }

        // ==========================================
        // 7. LẤY VỊ TRÍ HIỆN TẠI CỦA SẢN PHẨM
        // ==========================================
        public string GetProductLocation(string productID)
        {
            string query = "SELECT LocationID FROM Products WHERE ProductID = @ProductID";
            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@ProductID", productID);
                    object result = cmd.ExecuteScalar();

                    if (result != null && result != DBNull.Value)
                    {
                        return $"{{\"locationID\":\"{result.ToString()}\"}}";
                    }
                    return "{}";
                }
            }
        }

        // ==========================================
        // 8. DUYỆT PHIẾU NHẬP (ADMIN) - TẠO LÔ + LƯU LỊCH SỬ GIÁ
        // ==========================================
        public string ApproveReceipt(string receiptID)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            string currentUser = GetCurrentUser();

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlTransaction transaction = conn.BeginTransaction())
                {
                    try
                    {
                        // 1. Kiểm tra phiếu tồn tại và chưa duyệt
                        string checkQuery = "SELECT Status FROM Receipts WHERE ReceiptID = @ReceiptID";
                        int status;
                        using (SqlCommand cmd = new SqlCommand(checkQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@ReceiptID", receiptID);
                            status = (int)cmd.ExecuteScalar();
                            if (status != 0)
                                return "error:Phiếu không ở trạng thái chờ duyệt";
                        }

                        // 2. Lấy chi tiết phiếu nhập
                        string detailQuery = @"
                            SELECT ReceiptDetailID, ProductID, Quantity, UnitPrice, LocationID
                            FROM ReceiptDetails 
                            WHERE ReceiptID = @ReceiptID";

                        var details = new List<ReceiptDetail>();
                        using (SqlCommand cmd = new SqlCommand(detailQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@ReceiptID", receiptID);
                            using (SqlDataReader reader = cmd.ExecuteReader())
                            {
                                while (reader.Read())
                                {
                                    details.Add(new ReceiptDetail
                                    {
                                        receiptDetailID = Convert.ToInt32(reader["ReceiptDetailID"]),
                                        productID = reader["ProductID"].ToString(),
                                        quantity = Convert.ToInt32(reader["Quantity"]),
                                        unitPrice = Convert.ToDecimal(reader["UnitPrice"]),
                                        locationID = reader["LocationID"]?.ToString() ?? ""
                                    });
                                }
                            }
                        }

                        if (details.Count == 0)
                            return "error:Không có chi tiết phiếu nhập";

                        // 3. Xử lý từng chi tiết
                        foreach (var detail in details)
                        {
                            // 3a. LƯU LỊCH SỬ GIÁ VÀO PRICEHISTORY
                            string priceHistoryQuery = @"
                                INSERT INTO PriceHistory (ProductID, UnitPrice, EffectiveDate, UpdatedBy, ReceiptDetailID, Notes)
                                VALUES (@ProductID, @UnitPrice, GETDATE(), @UpdatedBy, @ReceiptDetailID, @Notes)";

                            using (SqlCommand cmd = new SqlCommand(priceHistoryQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@ProductID", detail.productID);
                                cmd.Parameters.AddWithValue("@UnitPrice", detail.unitPrice);
                                cmd.Parameters.AddWithValue("@UpdatedBy", currentUser);
                                cmd.Parameters.AddWithValue("@ReceiptDetailID", detail.receiptDetailID);
                                cmd.Parameters.AddWithValue("@Notes", $"Nhập từ phiếu {receiptID}");
                                cmd.ExecuteNonQuery();
                            }

                            // 3b. TẠO LÔ HÀNG TRONG INVENTORYBATCH
                            // 3b. ⭐ TẠO LÔ HÀNG TRONG INVENTORYBATCH (CÓ LƯU GIÁ) ⭐
                            string batchQuery = @"
                                INSERT INTO InventoryBatch (
                                    ProductID, ReceiptDetailID, LocationID, 
                                    Quantity, RemainingQuantity, UnitPrice, ReceivedDate, Status, Notes
                                )
                                VALUES (
                                    @ProductID, @ReceiptDetailID, @LocationID, 
                                    @Quantity, @Quantity, @UnitPrice, GETDATE(), 1, @Notes
                                )";

                            using (SqlCommand cmd = new SqlCommand(batchQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@ProductID", detail.productID);
                                cmd.Parameters.AddWithValue("@ReceiptDetailID", detail.receiptDetailID);
                                cmd.Parameters.AddWithValue("@LocationID",
                                    string.IsNullOrEmpty(detail.locationID) ? (object)DBNull.Value : detail.locationID);
                                cmd.Parameters.AddWithValue("@Quantity", detail.quantity);
                                cmd.Parameters.AddWithValue("@UnitPrice", detail.unitPrice);  // ⭐ LƯU GIÁ VÀO LÔ
                                cmd.Parameters.AddWithValue("@Notes", $"Nhập từ phiếu {receiptID}");
                                cmd.ExecuteNonQuery();
                            }
                        }

                        // 4. Cập nhật trạng thái phiếu
                        string updateStatusQuery = @"
                            UPDATE Receipts 
                            SET Status = 1, 
                                ApprovedBy = @ApprovedBy, 
                                ApprovedDate = GETDATE() 
                            WHERE ReceiptID = @ReceiptID";

                        using (SqlCommand cmd = new SqlCommand(updateStatusQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@ReceiptID", receiptID);
                            cmd.Parameters.AddWithValue("@ApprovedBy", currentUser);
                            cmd.ExecuteNonQuery();
                        }

                        // 5. ⭐ CẬP NHẬT TỒN KHO CHO SẢN PHẨM ⭐
                        foreach (var detail in details)
                        {
                            // Cập nhật Quantity = tổng tồn từ InventoryBatch
                            string updateQuantityQuery = @"
                                UPDATE Products 
                                SET Quantity = ISNULL((
                                    SELECT SUM(RemainingQuantity) 
                                    FROM InventoryBatch 
                                    WHERE ProductID = Products.ProductID 
                                        AND Status = 1
                                ), 0),
                                UpdatedDate = GETDATE(),
                                UpdatedBy = @UpdatedBy
                                WHERE ProductID = @ProductID";

                            using (SqlCommand cmd = new SqlCommand(updateQuantityQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@UpdatedBy", currentUser);
                                cmd.Parameters.AddWithValue("@ProductID", detail.productID);
                                cmd.ExecuteNonQuery();
                            }

                            // ⭐ Cập nhật UnitPrice = giá từ ReceiptDetails của lô mới nhất ⭐
                            string updatePriceQuery = @"
                                UPDATE Products 
                                SET UnitPrice = ISNULL((
                                    SELECT TOP 1 rd.UnitPrice
                                    FROM InventoryBatch ib
                                    INNER JOIN ReceiptDetails rd ON ib.ReceiptDetailID = rd.ReceiptDetailID
                                    WHERE ib.ProductID = Products.ProductID 
                                        AND ib.Status = 1
                                        AND ib.RemainingQuantity > 0
                                    ORDER BY ib.ReceivedDate DESC
                                ), 0)
                                WHERE ProductID = @ProductID";

                            using (SqlCommand cmd = new SqlCommand(updatePriceQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@ProductID", detail.productID);
                                cmd.ExecuteNonQuery();
                            }
                        }

                        transaction.Commit();
                        return "success";
                    }
                    catch (Exception ex)
                    {
                        AppLogger.LogException("ReceiptService.ApproveReceipt", ex);
                        transaction.Rollback();
                        return $"error:{ex.Message}";
                    }
                }
            }
        }

        // ==========================================
        // 9. LẤY DANH SÁCH PHIẾU NHẬP CÓ LỌC
        // ==========================================
        public string GetFilteredReceipts(string keyword, string statusFilter, string fromDate, string toDate)
        {
            string query = @"
                SELECT 
                    r.ReceiptID,
                    r.ReceiptDate,
                    r.SupplierName,
                    u.FullName AS CreatedByName,
                    r.Status,
                    r.TotalPrice,
                    r.Notes,
                    r.CreatedDate,
                    r.ApprovedDate,
                    r.RejectReason,
                    (SELECT COUNT(*) FROM ReceiptDetails WHERE ReceiptID = r.ReceiptID) AS ItemCount
                FROM Receipts r
                LEFT JOIN Users u ON r.CreatedBy = u.UserID
                WHERE 1=1";

            var parameters = new List<SqlParameter>();

            if (!string.IsNullOrEmpty(keyword))
            {
                query += @" AND (
                    r.ReceiptID LIKE @Keyword 
                    OR r.SupplierName LIKE @Keyword 
                    OR u.FullName LIKE @Keyword
                )";
                parameters.Add(new SqlParameter("@Keyword", $"%{keyword}%"));
            }

            if (!string.IsNullOrEmpty(statusFilter) && statusFilter != "all")
            {
                query += " AND r.Status = @Status";
                parameters.Add(new SqlParameter("@Status", Convert.ToInt32(statusFilter)));
            }

            if (!string.IsNullOrEmpty(fromDate))
            {
                query += " AND CAST(r.ReceiptDate AS DATE) >= @FromDate";
                parameters.Add(new SqlParameter("@FromDate", DateTime.Parse(fromDate)));
            }

            if (!string.IsNullOrEmpty(toDate))
            {
                query += " AND CAST(r.ReceiptDate AS DATE) <= @ToDate";
                parameters.Add(new SqlParameter("@ToDate", DateTime.Parse(toDate)));
            }

            query += " ORDER BY r.CreatedDate DESC";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    foreach (var param in parameters)
                        cmd.Parameters.Add(param);

                    using (SqlDataReader reader = cmd.ExecuteReader())
                    {
                        var list = new List<object>();
                        while (reader.Read())
                        {
                            int status = Convert.ToInt32(reader["Status"]);
                            string statusText = status == 0 ? "Chờ duyệt" :
                                                status == 1 ? "Đã duyệt" : "Từ chối";

                            list.Add(new
                            {
                                receiptID = reader["ReceiptID"].ToString(),
                                receiptDate = Convert.ToDateTime(reader["ReceiptDate"]).ToString("dd/MM/yyyy HH:mm"),
                                supplierName = reader["SupplierName"]?.ToString() ?? "",
                                createdByName = reader["CreatedByName"]?.ToString() ?? "",
                                status = status,
                                statusText = statusText,
                                totalPrice = Convert.ToDecimal(reader["TotalPrice"]),
                                itemCount = Convert.ToInt32(reader["ItemCount"]),
                                notes = reader["Notes"]?.ToString() ?? "",
                                createdDate = Convert.ToDateTime(reader["CreatedDate"]).ToString("dd/MM/yyyy HH:mm"),
                                approvedDate = reader["ApprovedDate"] != DBNull.Value ? Convert.ToDateTime(reader["ApprovedDate"]).ToString("dd/MM/yyyy HH:mm") : "",
                                rejectReason = reader["RejectReason"]?.ToString() ?? ""
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }

        // ==========================================
        // 10. TÌM KIẾM PHIẾU NHẬP THEO TỪ KHÓA
        // ==========================================
        public string SearchReceipts(string keyword)
        {
            string query = @"
                SELECT 
                    r.ReceiptID,
                    r.ReceiptDate,
                    r.SupplierName,
                    u.FullName AS CreatedByName,
                    r.Status,
                    r.TotalPrice,
                    r.Notes,
                    r.CreatedDate,
                    r.ApprovedDate,
                    r.RejectReason,
                    (SELECT COUNT(*) FROM ReceiptDetails WHERE ReceiptID = r.ReceiptID) AS ItemCount
                FROM Receipts r
                LEFT JOIN Users u ON r.CreatedBy = u.UserID
                WHERE 
                    r.ReceiptID LIKE @Keyword 
                    OR r.SupplierName LIKE @Keyword 
                    OR u.FullName LIKE @Keyword
                    OR CAST(r.ReceiptDate AS NVARCHAR(MAX)) LIKE @Keyword
                ORDER BY r.CreatedDate DESC";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@Keyword", $"%{keyword}%");

                    using (SqlDataReader reader = cmd.ExecuteReader())
                    {
                        var list = new List<object>();
                        while (reader.Read())
                        {
                            int status = Convert.ToInt32(reader["Status"]);
                            string statusText = status == 0 ? "Chờ duyệt" :
                                                status == 1 ? "Đã duyệt" : "Từ chối";

                            list.Add(new
                            {
                                receiptID = reader["ReceiptID"].ToString(),
                                receiptDate = Convert.ToDateTime(reader["ReceiptDate"]).ToString("dd/MM/yyyy HH:mm"),
                                supplierName = reader["SupplierName"]?.ToString() ?? "",
                                createdByName = reader["CreatedByName"]?.ToString() ?? "",
                                status = status,
                                statusText = statusText,
                                totalPrice = Convert.ToDecimal(reader["TotalPrice"]),
                                itemCount = Convert.ToInt32(reader["ItemCount"]),
                                notes = reader["Notes"]?.ToString() ?? "",
                                createdDate = Convert.ToDateTime(reader["CreatedDate"]).ToString("dd/MM/yyyy HH:mm"),
                                approvedDate = reader["ApprovedDate"] != DBNull.Value ? Convert.ToDateTime(reader["ApprovedDate"]).ToString("dd/MM/yyyy HH:mm") : "",
                                rejectReason = reader["RejectReason"]?.ToString() ?? ""
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }

        // ==========================================
        // 11. TỪ CHỐI PHIẾU NHẬP (ADMIN)
        // ==========================================
        public string RejectReceipt(string receiptID, string reason)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            if (string.IsNullOrWhiteSpace(reason))
                return "error:Vui lòng nhập lý do từ chối";

            string currentUser = GetCurrentUser();

            string query = @"
                UPDATE Receipts 
                SET Status = 2, ApprovedBy = @ApprovedBy, ApprovedDate = GETDATE(), RejectReason = @RejectReason 
                WHERE ReceiptID = @ReceiptID AND Status = 0";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@ReceiptID", receiptID);
                    cmd.Parameters.AddWithValue("@ApprovedBy", currentUser);
                    cmd.Parameters.AddWithValue("@RejectReason", reason);
                    int rows = cmd.ExecuteNonQuery();
                    return rows > 0 ? "success" : "error:Không tìm thấy phiếu hoặc phiếu đã được xử lý";
                }
            }
        }

        // ==========================================
        // 12. TÍNH LẠI TỒN KHO CHO TẤT CẢ SẢN PHẨM
        // ==========================================
        public string RecalculateAllInventory()
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            try
            {
                using (SqlConnection conn = Database.Database.GetConnection())
                {
                    conn.Open();
                    using (SqlTransaction transaction = conn.BeginTransaction())
                    {
                        try
                        {
                            string query = @"
                                UPDATE Products 
                                SET 
                                    Quantity = ISNULL((
                                        SELECT SUM(ib.RemainingQuantity) 
                                        FROM InventoryBatch ib
                                        WHERE ib.ProductID = Products.ProductID 
                                            AND ib.Status = 1
                                    ), 0),
                                    UnitPrice = ISNULL((
                                        SELECT TOP 1 rd.UnitPrice
                                        FROM InventoryBatch ib
                                        INNER JOIN ReceiptDetails rd ON ib.ReceiptDetailID = rd.ReceiptDetailID
                                        WHERE ib.ProductID = Products.ProductID 
                                            AND ib.Status = 1
                                            AND ib.RemainingQuantity > 0
                                        ORDER BY ib.ReceivedDate DESC
                                    ), 0),
                                    UpdatedDate = GETDATE()
                                WHERE Status = 1";

                            using (SqlCommand cmd = new SqlCommand(query, conn, transaction))
                            {
                                int affected = cmd.ExecuteNonQuery();
                                transaction.Commit();
                                return $"success:Đã cập nhật {affected} sản phẩm";
                            }
                        }
                        catch (Exception ex)
                        {
                            AppLogger.LogException("ReceiptService.RecalculateAllInventory", ex);
                            transaction.Rollback();
                            return $"error:{ex.Message}";
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("ReceiptService.RecalculateAllInventory", ex);
                return $"error:{ex.Message}";
            }
        }
    }

    // ==========================================
    // CLASS HỖ TRỢ
    // ==========================================
    public class ReceiptItem
    {
        public string productID { get; set; }
        public int quantity { get; set; }
        public decimal unitPrice { get; set; }
        public string department { get; set; }
        public string locationID { get; set; }
        public string description { get; set; }
    }

    public class ReceiptDetail
    {
        public int receiptDetailID { get; set; }
        public string productID { get; set; }
        public int quantity { get; set; }
        public decimal unitPrice { get; set; }
        public string locationID { get; set; }
    }
}