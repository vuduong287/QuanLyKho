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
    public class IssueService
    {
        private readonly Form1 _form;

        public IssueService(Form1 form)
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
        // 1. TẠO MÃ PHIẾU XUẤT TỰ ĐỘNG
        // ==========================================
        private string GenerateIssueCode()
        {
            string today = DateTime.Now.ToString("yyyyMMdd");
            string prefix = "PX";
            string query = @"
                SELECT ISNULL(MAX(CAST(SUBSTRING(IssueID, 11, 3) AS INT)), 0) + 1
                FROM Issues 
                WHERE IssueID LIKE @Pattern";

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
        // 2. LẤY DANH SÁCH SẢN PHẨM CÓ TỒN KHO
        // ==========================================
        public string GetProductsWithStock()
        {
            string query = @"
                SELECT 
                    p.ProductID,
                    p.ProductName,
                    p.Unit,
                    p.LocationID,
                    l.LocationName,
                    p.UnitPrice,
                    ISNULL(SUM(ib.RemainingQuantity), 0) AS TotalStock,
                    COUNT(ib.BatchID) AS BatchCount
                FROM Products p
                LEFT JOIN InventoryBatch ib ON p.ProductID = ib.ProductID 
                    AND ib.RemainingQuantity > 0 AND ib.Status = 1
                LEFT JOIN Locations l ON p.LocationID = l.LocationID
                WHERE p.Status = 1
                GROUP BY p.ProductID, p.ProductName, p.Unit, p.LocationID, l.LocationName, p.UnitPrice
                HAVING ISNULL(SUM(ib.RemainingQuantity), 0) > 0
                ORDER BY p.ProductID";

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
                            unit = reader["Unit"].ToString(),
                            locationID = reader["LocationID"]?.ToString() ?? "",
                            locationName = reader["LocationName"]?.ToString() ?? "",
                            unitPrice = Convert.ToDecimal(reader["UnitPrice"]),
                            totalStock = Convert.ToInt32(reader["TotalStock"]),
                            batchCount = Convert.ToInt32(reader["BatchCount"])
                        });
                    }
                    return JsonSerializer.Serialize(list);
                }
            }
        }

        // ==========================================
        // 3. LẤY DANH SÁCH LÔ THEO SẢN PHẨM (FIFO)
        // ==========================================
        public string GetBatchesByProduct(string productID)
        {
            string query = @"
                SELECT 
                    ib.BatchID,
                    ib.LocationID,
                    l.LocationName,
                    ib.RemainingQuantity,
                    ib.UnitPrice,
                    ib.ReceivedDate,
                    rd.ReceiptID
                FROM InventoryBatch ib
                LEFT JOIN Locations l ON ib.LocationID = l.LocationID
                LEFT JOIN ReceiptDetails rd ON ib.ReceiptDetailID = rd.ReceiptDetailID
                WHERE ib.ProductID = @ProductID 
                    AND ib.RemainingQuantity > 0 
                    AND ib.Status = 1
                ORDER BY ib.ReceivedDate ASC";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@ProductID", productID);
                    using (SqlDataReader reader = cmd.ExecuteReader())
                    {
                        var list = new List<object>();
                        while (reader.Read())
                        {
                            list.Add(new
                            {
                                batchID = Convert.ToInt32(reader["BatchID"]),
                                locationID = reader["LocationID"].ToString(),
                                locationName = reader["LocationName"]?.ToString() ?? "",
                                remainingQuantity = Convert.ToInt32(reader["RemainingQuantity"]),
                                unitPrice = Convert.ToDecimal(reader["UnitPrice"]),
                                receivedDate = Convert.ToDateTime(reader["ReceivedDate"]).ToString("dd/MM/yyyy HH:mm"),
                                receiptID = reader["ReceiptID"].ToString()
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }
        // ==========================================
        // 4. TẠO PHIẾU XUẤT (CHỜ DUYỆT - KHÔNG TRỪ KHO)
        // ==========================================
        public string CreateIssue(string issueDate, string receiver, string notes, string itemsJson)
        {
            if (!_form.CurrentUser.HasValue)
                return "error:Vui lòng đăng nhập";

            try
            {
                var items = JsonSerializer.Deserialize<List<IssueItem>>(itemsJson);
                if (items == null || items.Count == 0)
                    return "error:Vui lòng thêm ít nhất một mặt hàng";

                string issueID = GenerateIssueCode();
                string currentUser = GetCurrentUser();

                // ⭐ Lấy giờ hiện tại 1 lần duy nhất
                DateTime now = DateTime.Now;

                using (SqlConnection conn = Database.Database.GetConnection())
                {
                    conn.Open();
                    using (SqlTransaction transaction = conn.BeginTransaction())
                    {
                        try
                        {
                            // 1. INSERT phiếu xuất
                            string issueQuery = @"
                        INSERT INTO Issues (IssueID, IssueDate, Receiver, CreatedBy, Status, Notes, CreatedDate)
                        VALUES (@IssueID, @IssueDate, @Receiver, @CreatedBy, 0, @Notes, @CreatedDate)";

                            using (SqlCommand cmd = new SqlCommand(issueQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@IssueID", issueID);
                                cmd.Parameters.AddWithValue("@IssueDate", now); // Dùng biến now
                                cmd.Parameters.AddWithValue("@Receiver", string.IsNullOrEmpty(receiver) ? (object)DBNull.Value : receiver);
                                cmd.Parameters.AddWithValue("@CreatedBy", currentUser);
                                cmd.Parameters.AddWithValue("@Notes", string.IsNullOrEmpty(notes) ? (object)DBNull.Value : notes);
                                cmd.Parameters.AddWithValue("@CreatedDate", now); // ⭐ Dùng biến now

                                cmd.ExecuteNonQuery();
                            }

                            decimal totalPrice = 0;

                            // 2. Xử lý từng mặt hàng
                            foreach (var item in items)
                            {
                                // ... (Phần kiểm tra tồn kho và insert IssueDetails giữ nguyên)
                                // 2a. Kiểm tra tồn kho
                                string checkStockQuery = @"
                            SELECT ISNULL(SUM(RemainingQuantity), 0) 
                            FROM InventoryBatch 
                            WHERE ProductID = @ProductID 
                                AND RemainingQuantity > 0 
                                AND Status = 1";

                                int totalStock;
                                using (SqlCommand cmd = new SqlCommand(checkStockQuery, conn, transaction))
                                {
                                    cmd.Parameters.AddWithValue("@ProductID", item.productID);
                                    totalStock = (int)cmd.ExecuteScalar();
                                }

                                if (totalStock < item.quantity)
                                {
                                    throw new Exception($"Sản phẩm '{item.productID}' không đủ tồn kho. Yêu cầu: {item.quantity}, Có: {totalStock}");
                                }

                                // 2b. Lấy giá xuất từ Products.UnitPrice
                                string getPriceQuery = @"SELECT UnitPrice FROM Products WHERE ProductID = @ProductID";
                                decimal unitPrice = 0;
                                using (SqlCommand cmd = new SqlCommand(getPriceQuery, conn, transaction))
                                {
                                    cmd.Parameters.AddWithValue("@ProductID", item.productID);
                                    object result = cmd.ExecuteScalar();
                                    if (result != null && result != DBNull.Value)
                                        unitPrice = Convert.ToDecimal(result);
                                }

                                // 2c. INSERT IssueDetails
                                string detailQuery = @"
                            INSERT INTO IssueDetails (IssueID, ProductID, Quantity, TotalPrice, LocationID, Notes)
                            VALUES (@IssueID, @ProductID, @Quantity, @TotalPrice, @LocationID, @Notes)";

                                decimal detailTotal = item.quantity * unitPrice;
                                using (SqlCommand cmd = new SqlCommand(detailQuery, conn, transaction))
                                {
                                    cmd.Parameters.AddWithValue("@IssueID", issueID);
                                    cmd.Parameters.AddWithValue("@ProductID", item.productID);
                                    cmd.Parameters.AddWithValue("@Quantity", item.quantity);
                                    cmd.Parameters.AddWithValue("@TotalPrice", detailTotal);
                                    cmd.Parameters.AddWithValue("@LocationID", string.IsNullOrEmpty(item.locationID) ? (object)DBNull.Value : item.locationID);
                                    cmd.Parameters.AddWithValue("@Notes", string.IsNullOrEmpty(item.notes) ? (object)DBNull.Value : item.notes);
                                    cmd.ExecuteNonQuery();
                                }

                                totalPrice += detailTotal;
                            }

                            // 3. Cập nhật tổng tiền phiếu xuất
                            string updateIssueTotalQuery = @"
                        UPDATE Issues 
                        SET TotalPrice = (SELECT ISNULL(SUM(TotalPrice), 0) FROM IssueDetails WHERE IssueID = @IssueID)
                        WHERE IssueID = @IssueID";

                            using (SqlCommand cmd = new SqlCommand(updateIssueTotalQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@IssueID", issueID);
                                cmd.ExecuteNonQuery();
                            }

                            transaction.Commit();
                            return $"success:{issueID}";
                        }
                        catch (Exception ex)
                        {
                            AppLogger.LogException("IssueService.CreateIssue", ex);
                            transaction.Rollback();
                            return $"error:{ex.Message}";
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("IssueService.CreateIssue", ex);
                return $"error:{ex.Message}";
            }
        }

        // ==========================================
        // 5. LẤY DANH SÁCH PHIẾU XUẤT
        // ==========================================
        public string GetIssues()
        {
            string query = @"
                SELECT 
                    i.IssueID,
                    i.IssueDate,
                    i.Receiver,
                    u.FullName AS CreatedByName,
                    i.Status,
                    i.TotalPrice,
                    i.Notes,
                    i.CreatedDate,
                    i.ApprovedDate,
                    i.RejectReason,
                    (SELECT COUNT(*) FROM IssueDetails WHERE IssueID = i.IssueID) AS ItemCount
                FROM Issues i
                LEFT JOIN Users u ON i.CreatedBy = u.UserID
                ORDER BY i.CreatedDate DESC";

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
                            issueID = reader["IssueID"].ToString(),
                            issueDate = Convert.ToDateTime(reader["IssueDate"]).ToString("dd/MM/yyyy HH:mm"),
                            receiver = reader["Receiver"]?.ToString() ?? "",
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
        // 6. LẤY CHI TIẾT PHIẾU XUẤT
        // ==========================================
        public string GetIssueDetail(string issueID)
        {
            string query = @"
                SELECT 
                    id.IssueDetailID,
                    id.ProductID,
                    p.ProductName,
                    id.Quantity,
                    id.TotalPrice,
                    id.LocationID,
                    l.LocationName,
                    id.Notes,
                    ibd.BatchID,
                    ibd.Quantity AS BatchQuantity,
                    ibd.UnitPrice,
                    ib.ReceivedDate
                FROM IssueDetails id
                LEFT JOIN Products p ON id.ProductID = p.ProductID
                LEFT JOIN Locations l ON id.LocationID = l.LocationID
                LEFT JOIN IssueBatchDetails ibd ON id.IssueDetailID = ibd.IssueDetailID
                LEFT JOIN InventoryBatch ib ON ibd.BatchID = ib.BatchID
                WHERE id.IssueID = @IssueID";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@IssueID", issueID);
                    using (SqlDataReader reader = cmd.ExecuteReader())
                    {
                        var list = new List<object>();
                        while (reader.Read())
                        {
                            list.Add(new
                            {
                                issueDetailID = Convert.ToInt32(reader["IssueDetailID"]),
                                productID = reader["ProductID"].ToString(),
                                productName = reader["ProductName"]?.ToString() ?? "",
                                quantity = Convert.ToInt32(reader["Quantity"]),
                                totalPrice = Convert.ToDecimal(reader["TotalPrice"]),
                                locationID = reader["LocationID"]?.ToString() ?? "",
                                locationName = reader["LocationName"]?.ToString() ?? "",
                                notes = reader["Notes"]?.ToString() ?? "",
                                batchID = reader["BatchID"] != DBNull.Value ? Convert.ToInt32(reader["BatchID"]) : 0,
                                batchQuantity = reader["BatchQuantity"] != DBNull.Value ? Convert.ToInt32(reader["BatchQuantity"]) : 0,
                                unitPrice = reader["UnitPrice"] != DBNull.Value ? Convert.ToDecimal(reader["UnitPrice"]) : 0,
                                receivedDate = reader["ReceivedDate"] != DBNull.Value ? Convert.ToDateTime(reader["ReceivedDate"]).ToString("dd/MM/yyyy HH:mm") : ""
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }

        // ==========================================
        // 7. DUYỆT PHIẾU XUẤT (ADMIN) - TRỪ TỒN KHO
        // ==========================================
        public string ApproveIssue(string issueID)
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
                        // 1. Cập nhật trạng thái phiếu
                        string queryUpdate = @"
                    UPDATE Issues 
                    SET Status = 1, ApprovedBy = @ApprovedBy, ApprovedDate = GETDATE() 
                    WHERE IssueID = @IssueID AND Status = 0";

                        using (SqlCommand cmd = new SqlCommand(queryUpdate, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@IssueID", issueID);
                            cmd.Parameters.AddWithValue("@ApprovedBy", currentUser);
                            int rows = cmd.ExecuteNonQuery();
                            if (rows == 0) throw new Exception("Không tìm thấy phiếu hoặc phiếu đã được xử lý");
                        }

                        // 2. Lấy danh sách chi tiết phiếu để trừ kho
                        string queryDetails = "SELECT IssueDetailID, ProductID, Quantity FROM IssueDetails WHERE IssueID = @IssueID";
                        var details = new List<dynamic>();
                        using (SqlCommand cmd = new SqlCommand(queryDetails, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@IssueID", issueID);
                            using (SqlDataReader reader = cmd.ExecuteReader())
                            {
                                while (reader.Read())
                                {
                                    details.Add(new
                                    {
                                        IssueDetailID = Convert.ToInt32(reader["IssueDetailID"]),
                                        ProductID = reader["ProductID"].ToString(),
                                        Quantity = Convert.ToInt32(reader["Quantity"])
                                    });
                                }
                            }
                        }

                        // 3. Xử lý trừ kho FIFO cho từng mặt hàng
                        foreach (var item in details)
                        {
                            // Lấy giá xuất
                            decimal unitPrice = 0;
                            using (SqlCommand cmd = new SqlCommand("SELECT UnitPrice FROM Products WHERE ProductID = @ProductID", conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@ProductID", item.ProductID);
                                unitPrice = Convert.ToDecimal(cmd.ExecuteScalar());
                            }

                            // Lấy danh sách lô theo FIFO
                            string getBatchesQuery = @"
                        SELECT BatchID, RemainingQuantity FROM InventoryBatch
                        WHERE ProductID = @ProductID AND RemainingQuantity > 0 AND Status = 1
                        ORDER BY ReceivedDate ASC";

                            var batches = new List<BatchInfo>();
                            using (SqlCommand cmd = new SqlCommand(getBatchesQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@ProductID", item.ProductID);
                                using (SqlDataReader reader = cmd.ExecuteReader())
                                {
                                    while (reader.Read())
                                    {
                                        batches.Add(new BatchInfo
                                        {
                                            batchID = Convert.ToInt32(reader["BatchID"]),
                                            remainingQuantity = Convert.ToInt32(reader["RemainingQuantity"])
                                        });
                                    }
                                }
                            }

                            // Trừ kho FIFO
                            int remainingToExport = item.Quantity;
                            foreach (var batch in batches)
                            {
                                if (remainingToExport <= 0) break;

                                int exportQty = Math.Min(remainingToExport, batch.remainingQuantity);
                                int newRemaining = batch.remainingQuantity - exportQty;

                                // Cập nhật InventoryBatch
                                string updateBatchQuery = @"
                            UPDATE InventoryBatch 
                            SET RemainingQuantity = @RemainingQuantity,
                                Status = CASE WHEN @RemainingQuantity = 0 THEN 0 ELSE 1 END
                            WHERE BatchID = @BatchID";
                                using (SqlCommand cmd = new SqlCommand(updateBatchQuery, conn, transaction))
                                {
                                    cmd.Parameters.AddWithValue("@RemainingQuantity", newRemaining);
                                    cmd.Parameters.AddWithValue("@BatchID", batch.batchID);
                                    cmd.ExecuteNonQuery();
                                }

                                // Lưu chi tiết xuất theo lô (IssueBatchDetails)
                                string batchDetailQuery = @"
                            INSERT INTO IssueBatchDetails (IssueDetailID, BatchID, Quantity, UnitPrice)
                            VALUES (@IssueDetailID, @BatchID, @Quantity, @UnitPrice)";
                                using (SqlCommand cmd = new SqlCommand(batchDetailQuery, conn, transaction))
                                {
                                    cmd.Parameters.AddWithValue("@IssueDetailID", item.IssueDetailID);
                                    cmd.Parameters.AddWithValue("@BatchID", batch.batchID);
                                    cmd.Parameters.AddWithValue("@Quantity", exportQty);
                                    cmd.Parameters.AddWithValue("@UnitPrice", unitPrice);
                                    cmd.ExecuteNonQuery();
                                }

                                remainingToExport -= exportQty;
                            }
                        }

                        // 4. Cập nhật tổng số lượng trong bảng Products
                        string updateProductQuery = @"
                    UPDATE Products 
                    SET Quantity = ISNULL((SELECT SUM(RemainingQuantity) FROM InventoryBatch WHERE ProductID = Products.ProductID AND Status = 1), 0)
                    WHERE ProductID IN (SELECT DISTINCT ProductID FROM IssueDetails WHERE IssueID = @IssueID)";
                        using (SqlCommand cmd = new SqlCommand(updateProductQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@IssueID", issueID);
                            cmd.ExecuteNonQuery();
                        }

                        transaction.Commit();
                        return "success";
                    }
                    catch (Exception ex)
                    {
                        AppLogger.LogException("IssueService.ApproveIssue", ex);
                        transaction.Rollback();
                        return $"error:{ex.Message}";
                    }
                }
            }
        }

        // ==========================================
        // 8. TỪ CHỐI PHIẾU XUẤT (ADMIN) - HOÀN LẠI TỒN KHO
        // ==========================================
        public string RejectIssue(string issueID, string reason)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            if (string.IsNullOrWhiteSpace(reason))
                return "error:Vui lòng nhập lý do từ chối";

            string currentUser = GetCurrentUser();

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlTransaction transaction = conn.BeginTransaction())
                {
                    try
                    {
                        // 1. Kiểm tra phiếu tồn tại và chưa duyệt
                        string checkQuery = "SELECT Status FROM Issues WHERE IssueID = @IssueID";
                        int status;
                        using (SqlCommand cmd = new SqlCommand(checkQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@IssueID", issueID);
                            status = (int)cmd.ExecuteScalar();
                            if (status != 0)
                                return "error:Phiếu không ở trạng thái chờ duyệt";
                        }

                        // 2. Lấy danh sách batch đã xuất để hoàn lại
                        string getBatchesQuery = @"
                            SELECT ibd.BatchID, ibd.Quantity
                            FROM IssueBatchDetails ibd
                            INNER JOIN IssueDetails id ON ibd.IssueDetailID = id.IssueDetailID
                            WHERE id.IssueID = @IssueID";

                        var batchList = new List<BatchRestore>();
                        using (SqlCommand cmd = new SqlCommand(getBatchesQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@IssueID", issueID);
                            using (SqlDataReader reader = cmd.ExecuteReader())
                            {
                                while (reader.Read())
                                {
                                    batchList.Add(new BatchRestore
                                    {
                                        batchID = Convert.ToInt32(reader["BatchID"]),
                                        quantity = Convert.ToInt32(reader["Quantity"])
                                    });
                                }
                            }
                        }

                        // 3. Hoàn lại số lượng cho các lô
                        foreach (var batch in batchList)
                        {
                            string restoreQuery = @"
                                UPDATE InventoryBatch 
                                SET RemainingQuantity = RemainingQuantity + @Quantity,
                                    Status = 1
                                WHERE BatchID = @BatchID";

                            using (SqlCommand cmd = new SqlCommand(restoreQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@Quantity", batch.quantity);
                                cmd.Parameters.AddWithValue("@BatchID", batch.batchID);
                                cmd.ExecuteNonQuery();
                            }
                        }

                        // 4. Cập nhật trạng thái phiếu
                        string updateQuery = @"
                            UPDATE Issues 
                            SET Status = 2, 
                                ApprovedBy = @ApprovedBy, 
                                ApprovedDate = GETDATE(), 
                                RejectReason = @RejectReason 
                            WHERE IssueID = @IssueID";

                        using (SqlCommand cmd = new SqlCommand(updateQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@IssueID", issueID);
                            cmd.Parameters.AddWithValue("@ApprovedBy", currentUser);
                            cmd.Parameters.AddWithValue("@RejectReason", reason);
                            cmd.ExecuteNonQuery();
                        }

                        // 5. Cập nhật tổng số lượng trong Products
                        string updateProductQuery = @"
                            UPDATE Products 
                            SET Quantity = ISNULL((
                                SELECT SUM(RemainingQuantity) 
                                FROM InventoryBatch 
                                WHERE ProductID = Products.ProductID 
                                    AND Status = 1
                            ), 0)
                            WHERE ProductID IN (
                                SELECT DISTINCT ProductID 
                                FROM IssueDetails 
                                WHERE IssueID = @IssueID
                            )";

                        using (SqlCommand cmd = new SqlCommand(updateProductQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@IssueID", issueID);
                            cmd.ExecuteNonQuery();
                        }

                        transaction.Commit();
                        return "success";
                    }
                    catch (Exception ex)
                    {
                        AppLogger.LogException("IssueService.RejectIssue", ex);
                        transaction.Rollback();
                        return $"error:{ex.Message}";
                    }
                }
            }
        }

        // ==========================================
        // 9. LẤY DANH SÁCH PHIẾU XUẤT CÓ LỌC
        // ==========================================
        public string GetFilteredIssues(string keyword, string statusFilter, string fromDate, string toDate)
        {
            string query = @"
                SELECT 
                    i.IssueID,
                    i.IssueDate,
                    i.Receiver,
                    u.FullName AS CreatedByName,
                    i.Status,
                    i.TotalPrice,
                    i.Notes,
                    i.CreatedDate,
                    i.ApprovedDate,
                    i.RejectReason,
                    (SELECT COUNT(*) FROM IssueDetails WHERE IssueID = i.IssueID) AS ItemCount
                FROM Issues i
                LEFT JOIN Users u ON i.CreatedBy = u.UserID
                WHERE 1=1";

            var parameters = new List<SqlParameter>();

            if (!string.IsNullOrEmpty(keyword))
            {
                query += @" AND (
                    i.IssueID LIKE @Keyword 
                    OR i.Receiver LIKE @Keyword 
                    OR u.FullName LIKE @Keyword
                )";
                parameters.Add(new SqlParameter("@Keyword", $"%{keyword}%"));
            }

            if (!string.IsNullOrEmpty(statusFilter) && statusFilter != "all")
            {
                query += " AND i.Status = @Status";
                parameters.Add(new SqlParameter("@Status", Convert.ToInt32(statusFilter)));
            }

            if (!string.IsNullOrEmpty(fromDate))
            {
                query += " AND CAST(i.IssueDate AS DATE) >= @FromDate";
                parameters.Add(new SqlParameter("@FromDate", DateTime.Parse(fromDate)));
            }

            if (!string.IsNullOrEmpty(toDate))
            {
                query += " AND CAST(i.IssueDate AS DATE) <= @ToDate";
                parameters.Add(new SqlParameter("@ToDate", DateTime.Parse(toDate)));
            }

            query += " ORDER BY i.CreatedDate DESC";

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
                                issueID = reader["IssueID"].ToString(),
                                issueDate = Convert.ToDateTime(reader["IssueDate"]).ToString("dd/MM/yyyy HH:mm"),
                                receiver = reader["Receiver"]?.ToString() ?? "",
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
    }

    // ==========================================
    // CLASS HỖ TRỢ
    // ==========================================
    public class IssueItem
    {
        public string productID { get; set; }
        public int quantity { get; set; }
        public string locationID { get; set; }
        public string notes { get; set; }
    }

    public class BatchInfo
    {
        public int batchID { get; set; }
        public int remainingQuantity { get; set; }
    }

    public class BatchRestore
    {
        public int batchID { get; set; }
        public int quantity { get; set; }
    }
}
