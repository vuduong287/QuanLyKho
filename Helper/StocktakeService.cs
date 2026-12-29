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
    public class StocktakeService
    {
        private readonly Form1 _form;

        public StocktakeService(Form1 form)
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
        // 1. TẠO MÃ PHIẾU KIỂM KÊ TỰ ĐỘNG
        // ==========================================
        private string GenerateStocktakeCode()
        {
            string today = DateTime.Now.ToString("yyyyMMdd");
            string prefix = "KTK";
            string query = @"
                SELECT ISNULL(MAX(CAST(SUBSTRING(StocktakeID, 12, 3) AS INT)), 0) + 1
                FROM Stocktakes 
                WHERE StocktakeID LIKE @Pattern";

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
        // 2. LẤY DANH SÁCH VỊ TRÍ
        // ==========================================
        public string GetLocationsForScope()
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
        // 3. LẤY DANH SÁCH LOẠI HÀNG
        // ==========================================
        public string GetCategoriesForScope()
        {
            string query = "SELECT CategoryID, CategoryName FROM ProductCategories ORDER BY CategoryID";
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
        // 4. LẤY DANH SÁCH HÀNG CẦN KIỂM KÊ THEO PHẠM VI
        // ==========================================
        public string GetProductsForStocktake(int scopeType, string scopeValuesJson)
        {
            try
            {
                string query = @"
                    SELECT 
                        p.ProductID,
                        p.ProductName,
                        p.Unit,
                        p.LocationID,
                        l.LocationName,
                        ISNULL(SUM(ib.RemainingQuantity), 0) AS SystemQuantity
                    FROM Products p
                    LEFT JOIN InventoryBatch ib ON p.ProductID = ib.ProductID 
                        AND ib.Status = 1 AND ib.RemainingQuantity > 0
                    LEFT JOIN Locations l ON p.LocationID = l.LocationID
                    WHERE p.Status = 1";

                var parameters = new List<SqlParameter>();

                if (scopeType == 1 && !string.IsNullOrEmpty(scopeValuesJson))
                {
                    var locations = JsonSerializer.Deserialize<List<string>>(scopeValuesJson);
                    if (locations != null && locations.Count > 0)
                    {
                        var locationParams = new List<string>();
                        for (int i = 0; i < locations.Count; i++)
                        {
                            string paramName = $"@Loc{i}";
                            locationParams.Add(paramName);
                            parameters.Add(new SqlParameter(paramName, locations[i]));
                        }
                        query += $" AND p.LocationID IN ({string.Join(",", locationParams)})";
                    }
                }
                else if (scopeType == 2 && !string.IsNullOrEmpty(scopeValuesJson))
                {
                    var categories = JsonSerializer.Deserialize<List<string>>(scopeValuesJson);
                    if (categories != null && categories.Count > 0)
                    {
                        var catParams = new List<string>();
                        for (int i = 0; i < categories.Count; i++)
                        {
                            string paramName = $"@Cat{i}";
                            catParams.Add(paramName);
                            parameters.Add(new SqlParameter(paramName, categories[i]));
                        }
                        query += $" AND p.CategoryID IN ({string.Join(",", catParams)})";
                    }
                }
                else if (scopeType == 4 && !string.IsNullOrEmpty(scopeValuesJson))
                {
                    var productIDs = JsonSerializer.Deserialize<List<string>>(scopeValuesJson);
                    if (productIDs != null && productIDs.Count > 0)
                    {
                        var productParams = new List<string>();
                        for (int i = 0; i < productIDs.Count; i++)
                        {
                            string paramName = $"@Prod{i}";
                            productParams.Add(paramName);
                            parameters.Add(new SqlParameter(paramName, productIDs[i]));
                        }
                        query += $" AND p.ProductID IN ({string.Join(",", productParams)})";
                    }
                }

                query += @"
                GROUP BY p.ProductID, p.ProductName, p.Unit, p.LocationID, l.LocationName
                HAVING ISNULL(SUM(ib.RemainingQuantity), 0) > 0
                ORDER BY p.ProductID";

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
                                list.Add(new
                                {
                                    productID = reader["ProductID"].ToString(),
                                    productName = reader["ProductName"].ToString(),
                                    unit = reader["Unit"].ToString(),
                                    locationID = reader["LocationID"]?.ToString() ?? "",
                                    locationName = reader["LocationName"]?.ToString() ?? "",
                                    systemQuantity = Convert.ToInt32(reader["SystemQuantity"])
                                });
                            }
                            return JsonSerializer.Serialize(list);
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("StocktakeService.GetProductsForStocktake", ex);
                return $"error:{ex.Message}";
            }
        }

        // ==========================================
        // 4b. LẤY TẤT CẢ SẢN PHẨM (CHO CHỌN MÃ HÀNG)
        // ==========================================
        public string GetAllProductsForScope()
        {
            string query = @"
                SELECT 
                    p.ProductID,
                    p.ProductName,
                    p.Unit,
                    p.CategoryID
                FROM Products p
                WHERE p.Status = 1
                    AND ISNULL((
                        SELECT SUM(RemainingQuantity) 
                        FROM InventoryBatch 
                        WHERE ProductID = p.ProductID AND Status = 1
                    ), 0) > 0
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
                            categoryID = reader["CategoryID"].ToString()
                        });
                    }
                    return JsonSerializer.Serialize(list);
                }
            }
        }

        // ==========================================
        // 5. TẠO PHIẾU KIỂM KÊ MỚI (CHƯA ĐẾM)
        // ==========================================
        public string CreateStocktake(string stocktakeDate, int scopeType, string scopeValuesJson, string notes, string itemsJson)
        {
            if (!_form.CurrentUser.HasValue)
                return "error:Vui lòng đăng nhập";

            try
            {
                var items = JsonSerializer.Deserialize<List<StocktakeItem>>(itemsJson);
                if (items == null || items.Count == 0)
                    return "error:Vui lòng thêm ít nhất một mặt hàng";

                string stocktakeID = GenerateStocktakeCode();
                string currentUser = GetCurrentUser();

                using (SqlConnection conn = Database.Database.GetConnection())
                {
                    conn.Open();
                    using (SqlTransaction transaction = conn.BeginTransaction())
                    {
                        try
                        {
                            string stocktakeQuery = @"
                                INSERT INTO Stocktakes (StocktakeID, StocktakeDate, CreatedBy, ScopeType, ScopeValue, Status, Notes)
                                VALUES (@StocktakeID, @StocktakeDate, @CreatedBy, @ScopeType, @ScopeValue, 0, @Notes)";

                            using (SqlCommand cmd = new SqlCommand(stocktakeQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@StocktakeID", stocktakeID);
                                cmd.Parameters.AddWithValue("@StocktakeDate", DateTime.Parse(stocktakeDate));
                                cmd.Parameters.AddWithValue("@CreatedBy", currentUser);
                                cmd.Parameters.AddWithValue("@ScopeType", scopeType);
                                cmd.Parameters.AddWithValue("@ScopeValue", string.IsNullOrEmpty(scopeValuesJson) ? (object)DBNull.Value : scopeValuesJson);
                                cmd.Parameters.AddWithValue("@Notes", string.IsNullOrEmpty(notes) ? (object)DBNull.Value : notes);
                                cmd.ExecuteNonQuery();
                            }

                            foreach (var item in items)
                            {
                                if (item.systemQuantity <= 0)
                                    continue;

                                string detailQuery = @"
                                    INSERT INTO StocktakeDetails (StocktakeID, ProductID, LocationID, SystemQuantity, ActualQuantity, CountStatus, Notes)
                                    VALUES (@StocktakeID, @ProductID, @LocationID, @SystemQuantity, NULL, 0, @Notes)";

                                using (SqlCommand cmd = new SqlCommand(detailQuery, conn, transaction))
                                {
                                    cmd.Parameters.AddWithValue("@StocktakeID", stocktakeID);
                                    cmd.Parameters.AddWithValue("@ProductID", item.productID);
                                    cmd.Parameters.AddWithValue("@LocationID", string.IsNullOrEmpty(item.locationID) ? (object)DBNull.Value : item.locationID);
                                    cmd.Parameters.AddWithValue("@SystemQuantity", item.systemQuantity);
                                    cmd.Parameters.AddWithValue("@Notes", string.IsNullOrEmpty(item.notes) ? (object)DBNull.Value : item.notes);
                                    cmd.ExecuteNonQuery();
                                }
                            }

                            transaction.Commit();
                            return $"success:{stocktakeID}";
                        }
                        catch (Exception ex)
                        {
                            AppLogger.LogException("StocktakeService.CreateStocktake", ex);
                            transaction.Rollback();
                            return $"error:{ex.Message}";
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("StocktakeService.CreateStocktake", ex);
                return $"error:{ex.Message}";
            }
        }

        // ==========================================
        // 6. LƯU SỐ LƯỢNG ĐÃ ĐẾM (NHÂN VIÊN)
        // ==========================================
        public string SaveCountedQuantities(string stocktakeID, string itemsJson)
        {
            if (!_form.CurrentUser.HasValue)
                return "error:Vui lòng đăng nhập";

            try
            {
                var items = JsonSerializer.Deserialize<List<CountedItem>>(itemsJson);
                if (items == null || items.Count == 0)
                    return "error:Vui lòng nhập số lượng thực tế";

                string currentUser = GetCurrentUser();

                using (SqlConnection conn = Database.Database.GetConnection())
                {
                    conn.Open();
                    using (SqlTransaction transaction = conn.BeginTransaction())
                    {
                        try
                        {
                            string checkQuery = "SELECT Status FROM Stocktakes WHERE StocktakeID = @ID";
                            int status;
                            using (SqlCommand cmd = new SqlCommand(checkQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@ID", stocktakeID);
                                object result = cmd.ExecuteScalar();
                                if (result == null)
                                    return "error:Không tìm thấy phiếu kiểm kê";
                                status = Convert.ToInt32(result);
                                if (status == 1)
                                    return "error:Phiếu đã được kiểm đếm, không thể sửa";
                                if (status == 2)
                                    return "error:Phiếu đã được xác nhận, không thể sửa";
                                if (status == 3)
                                    return "error:Phiếu đã bị hủy";
                            }

                            foreach (var item in items)
                            {
                                int countStatus = 1;
                                if (item.actualQuantity != item.systemQuantity)
                                {
                                    countStatus = 2;
                                }

                                string updateQuery = @"
                                    UPDATE StocktakeDetails 
                                    SET ActualQuantity = @ActualQuantity,
                                        CountStatus = @CountStatus,
                                        CountedBy = @CountedBy,
                                        CountedDate = GETDATE(),
                                        Notes = @Notes
                                    WHERE StocktakeDetailID = @ID";

                                using (SqlCommand cmd = new SqlCommand(updateQuery, conn, transaction))
                                {
                                    cmd.Parameters.AddWithValue("@ActualQuantity", item.actualQuantity);
                                    cmd.Parameters.AddWithValue("@CountStatus", countStatus);
                                    cmd.Parameters.AddWithValue("@CountedBy", currentUser);
                                    cmd.Parameters.AddWithValue("@Notes", string.IsNullOrEmpty(item.notes) ? (object)DBNull.Value : item.notes);
                                    cmd.Parameters.AddWithValue("@ID", item.stocktakeDetailID);
                                    cmd.ExecuteNonQuery();
                                }
                            }

                            string updateStocktakeQuery = @"
                                UPDATE Stocktakes 
                                SET Status = 1 
                                WHERE StocktakeID = @ID";

                            using (SqlCommand cmd = new SqlCommand(updateStocktakeQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@ID", stocktakeID);
                                cmd.ExecuteNonQuery();
                            }

                            transaction.Commit();
                            return "success:Đã lưu số lượng kiểm đếm";
                        }
                        catch (Exception ex)
                        {
                            AppLogger.LogException("StocktakeService.SaveCountedQuantities", ex);
                            transaction.Rollback();
                            return $"error:{ex.Message}";
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("StocktakeService.SaveCountedQuantities", ex);
                return $"error:{ex.Message}";
            }
        }

        // ==========================================
        // 7. LẤY DANH SÁCH PHIẾU KIỂM KÊ
        // ==========================================
        public string GetStocktakes()
        {
            string query = @"
                SELECT 
                    s.StocktakeID,
                    s.StocktakeDate,
                    s.ScopeType,
                    s.ScopeValue,
                    s.Status,
                    s.Notes,
                    u.FullName AS CreatedByName,
                    u2.FullName AS ConfirmedByName,
                    s.ConfirmedDate,
                    (SELECT COUNT(*) FROM StocktakeDetails WHERE StocktakeID = s.StocktakeID) AS ItemCount,
                    (SELECT COUNT(*) FROM StocktakeDetails WHERE StocktakeID = s.StocktakeID AND CountStatus = 2) AS DiffCount
                FROM Stocktakes s
                LEFT JOIN Users u ON s.CreatedBy = u.UserID
                LEFT JOIN Users u2 ON s.ConfirmedBy = u2.UserID
                ORDER BY s.StocktakeDate DESC";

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
                        string statusText = status == 0 ? "Chưa kiểm đếm" :
                                            status == 1 ? "Đã kiểm đếm" :
                                            status == 2 ? "Đã xác nhận" : "Đã hủy";
                        int scopeType = Convert.ToInt32(reader["ScopeType"]);
                        string scopeText = scopeType == 1 ? "Theo vị trí" :
                                          scopeType == 2 ? "Theo loại hàng" : "Toàn bộ kho";

                        list.Add(new
                        {
                            stocktakeID = reader["StocktakeID"].ToString(),
                            stocktakeDate = Convert.ToDateTime(reader["StocktakeDate"]).ToString("dd/MM/yyyy"),
                            scopeType = scopeType,
                            scopeText = scopeText,
                            status = status,
                            statusText = statusText,
                            createdByName = reader["CreatedByName"]?.ToString() ?? "",
                            confirmedByName = reader["ConfirmedByName"]?.ToString() ?? "",
                            confirmedDate = reader["ConfirmedDate"] != DBNull.Value ?
                                Convert.ToDateTime(reader["ConfirmedDate"]).ToString("dd/MM/yyyy HH:mm") : "",
                            itemCount = Convert.ToInt32(reader["ItemCount"]),
                            diffCount = Convert.ToInt32(reader["DiffCount"]),
                            notes = reader["Notes"]?.ToString() ?? ""
                        });
                    }
                    return JsonSerializer.Serialize(list);
                }
            }
        }

        // ==========================================
        // 8. LẤY CHI TIẾT PHIẾU KIỂM KÊ
        // ==========================================
        public string GetStocktakeDetail(string stocktakeID)
        {
            if (string.IsNullOrWhiteSpace(stocktakeID))
            {
                return "error:Mã phiếu kiểm kê không hợp lệ (null hoặc rỗng)";
            }
            string query = @"
                SELECT 
                    sd.StocktakeDetailID,
                    sd.ProductID,
                    p.ProductName,
                    p.Unit,
                    sd.LocationID,
                    l.LocationName,
                    sd.SystemQuantity,
                    sd.ActualQuantity,
                    sd.DifferenceQuantity,
                    sd.CountStatus,
                    sd.Notes,
                    u.FullName AS CountedByName,
                    sd.CountedDate
                FROM StocktakeDetails sd
                LEFT JOIN Products p ON sd.ProductID = p.ProductID
                LEFT JOIN Locations l ON sd.LocationID = l.LocationID
                LEFT JOIN Users u ON sd.CountedBy = u.UserID
                WHERE sd.StocktakeID = @StocktakeID
                ORDER BY sd.ProductID";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@StocktakeID", stocktakeID);
                    using (SqlDataReader reader = cmd.ExecuteReader())
                    {
                        var list = new List<object>();
                        while (reader.Read())
                        {
                            list.Add(new
                            {
                                stocktakeDetailID = Convert.ToInt32(reader["StocktakeDetailID"]),
                                productID = reader["ProductID"].ToString(),
                                productName = reader["ProductName"]?.ToString() ?? "",
                                unit = reader["Unit"]?.ToString() ?? "",
                                locationID = reader["LocationID"]?.ToString() ?? "",
                                locationName = reader["LocationName"]?.ToString() ?? "",
                                systemQuantity = Convert.ToInt32(reader["SystemQuantity"]),
                                actualQuantity = reader["ActualQuantity"] != DBNull.Value ?
                                    Convert.ToInt32(reader["ActualQuantity"]) : (int?)null,
                                differenceQuantity = reader["DifferenceQuantity"] != DBNull.Value ?
                                    Convert.ToInt32(reader["DifferenceQuantity"]) : (int?)null,
                                countStatus = Convert.ToInt32(reader["CountStatus"]),
                                notes = reader["Notes"]?.ToString() ?? "",
                                countedByName = reader["CountedByName"]?.ToString() ?? "",
                                countedDate = reader["CountedDate"] != DBNull.Value ?
                                    Convert.ToDateTime(reader["CountedDate"]).ToString("dd/MM/yyyy HH:mm") : ""
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }

        // ==========================================
        // 9. CẬP NHẬT SỐ LƯỢNG THỰC TẾ
        // ==========================================
        public string UpdateActualQuantity(int stocktakeDetailID, int actualQuantity, string notes)
        {
            if (!_form.CurrentUser.HasValue)
                return "error:Vui lòng đăng nhập";

            try
            {
                string currentUser = GetCurrentUser();

                using (SqlConnection conn = Database.Database.GetConnection())
                {
                    conn.Open();

                    string getQuery = "SELECT SystemQuantity FROM StocktakeDetails WHERE StocktakeDetailID = @ID";
                    int systemQty;
                    using (SqlCommand cmd = new SqlCommand(getQuery, conn))
                    {
                        cmd.Parameters.AddWithValue("@ID", stocktakeDetailID);
                        object result = cmd.ExecuteScalar();
                        if (result == null) return "error:Không tìm thấy chi tiết";
                        systemQty = Convert.ToInt32(result);
                    }

                    int countStatus = 1;
                    if (actualQuantity != systemQty) countStatus = 2;

                    string updateQuery = @"
                        UPDATE StocktakeDetails 
                        SET ActualQuantity = @ActualQuantity,
                            CountStatus = @CountStatus,
                            CountedBy = @CountedBy,
                            CountedDate = GETDATE(),
                            Notes = @Notes
                        WHERE StocktakeDetailID = @ID";

                    using (SqlCommand cmd = new SqlCommand(updateQuery, conn))
                    {
                        cmd.Parameters.AddWithValue("@ActualQuantity", actualQuantity);
                        cmd.Parameters.AddWithValue("@CountStatus", countStatus);
                        cmd.Parameters.AddWithValue("@CountedBy", currentUser);
                        cmd.Parameters.AddWithValue("@Notes", string.IsNullOrEmpty(notes) ? (object)DBNull.Value : notes);
                        cmd.Parameters.AddWithValue("@ID", stocktakeDetailID);
                        int rows = cmd.ExecuteNonQuery();
                        return rows > 0 ? "success" : "error:Không thể cập nhật";
                    }
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("StocktakeService.UpdateActualQuantity", ex);
                return $"error:{ex.Message}";
            }
        }

        // ==========================================
        // 10. XÁC NHẬN KIỂM KÊ (ADMIN) - CHỈ ĐỔI STATUS
        // ==========================================
        public string ConfirmStocktake(string stocktakeID, string reason)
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
                        // 1. Kiểm tra phiếu phải ở trạng thái "Đã kiểm đếm" (1)
                        string checkQuery = "SELECT Status FROM Stocktakes WHERE StocktakeID = @ID";
                        int status;
                        using (SqlCommand cmd = new SqlCommand(checkQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@ID", stocktakeID);
                            object result = cmd.ExecuteScalar();
                            if (result == null)
                                return "error:Không tìm thấy phiếu kiểm kê";
                            status = Convert.ToInt32(result);
                            if (status == 0)
                                return "error:Phiếu chưa được kiểm đếm";
                            if (status == 2)
                                return "error:Phiếu đã được xác nhận";
                            if (status == 3)
                                return "error:Phiếu đã bị hủy";
                        }

                        // 2. Kiểm tra còn dòng nào chênh lệch chưa xử lý không
                        string checkDiffQuery = @"
                            SELECT COUNT(*) FROM StocktakeDetails
                            WHERE StocktakeID = @ID AND CountStatus = 2";
                        int diffCount;
                        using (SqlCommand cmd = new SqlCommand(checkDiffQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@ID", stocktakeID);
                            diffCount = (int)cmd.ExecuteScalar();
                        }

                        if (diffCount > 0)
                            return $"error:Còn {diffCount} mặt hàng chênh lệch chưa được điều chỉnh";

                        // 3. Chỉ UPDATE Status = 2
                        string updateQuery = @"
                            UPDATE Stocktakes 
                            SET Status = 2, 
                                ConfirmedBy = @ConfirmedBy, 
                                ConfirmedDate = GETDATE() 
                            WHERE StocktakeID = @ID";

                        using (SqlCommand cmd = new SqlCommand(updateQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@ID", stocktakeID);
                            cmd.Parameters.AddWithValue("@ConfirmedBy", currentUser);
                            cmd.ExecuteNonQuery();
                        }

                        transaction.Commit();
                        return "success:Đã xác nhận phiếu kiểm kê";
                    }
                    catch (Exception ex)
                    {
                        AppLogger.LogException("StocktakeService.ConfirmStocktake", ex);
                        transaction.Rollback();
                        return $"error:{ex.Message}";
                    }
                }
            }
        }

        // ==========================================
        // 11. LẤY LỊCH SỬ ĐIỀU CHỈNH
        // ==========================================
        public string GetAdjustmentHistory(string stocktakeID = null)
        {
            string query = @"
                SELECT 
                    ah.AdjustmentID,
                    ah.StocktakeID,
                    ah.ProductID,
                    p.ProductName,
                    ah.LocationID,
                    l.LocationName,
                    ah.OldQuantity,
                    ah.NewQuantity,
                    ah.DifferenceQuantity,
                    ah.Reason,
                    u.FullName AS AdjustedByName,
                    ah.AdjustedDate
                FROM AdjustmentHistory ah
                LEFT JOIN Products p ON ah.ProductID = p.ProductID
                LEFT JOIN Locations l ON ah.LocationID = l.LocationID
                LEFT JOIN Users u ON ah.AdjustedBy = u.UserID
                WHERE 1=1";

            if (!string.IsNullOrEmpty(stocktakeID))
            {
                query += " AND ah.StocktakeID = @StocktakeID";
            }

            query += " ORDER BY ah.AdjustedDate DESC";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    if (!string.IsNullOrEmpty(stocktakeID))
                        cmd.Parameters.AddWithValue("@StocktakeID", stocktakeID);

                    using (SqlDataReader reader = cmd.ExecuteReader())
                    {
                        var list = new List<object>();
                        while (reader.Read())
                        {
                            list.Add(new
                            {
                                adjustmentID = Convert.ToInt32(reader["AdjustmentID"]),
                                stocktakeID = reader["StocktakeID"].ToString(),
                                productID = reader["ProductID"].ToString(),
                                productName = reader["ProductName"]?.ToString() ?? "",
                                locationID = reader["LocationID"]?.ToString() ?? "",
                                locationName = reader["LocationName"]?.ToString() ?? "",
                                oldQuantity = Convert.ToInt32(reader["OldQuantity"]),
                                newQuantity = Convert.ToInt32(reader["NewQuantity"]),
                                differenceQuantity = Convert.ToInt32(reader["DifferenceQuantity"]),
                                reason = reader["Reason"].ToString(),
                                adjustedByName = reader["AdjustedByName"]?.ToString() ?? "",
                                adjustedDate = Convert.ToDateTime(reader["AdjustedDate"]).ToString("dd/MM/yyyy HH:mm")
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }

        // ==========================================
        // 12. HỦY PHIẾU KIỂM KÊ (ADMIN)
        // ==========================================
        public string CancelStocktake(string stocktakeID, string reason)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            if (string.IsNullOrWhiteSpace(reason))
                return "error:Vui lòng nhập lý do hủy";

            string currentUser = GetCurrentUser();

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlTransaction transaction = conn.BeginTransaction())
                {
                    try
                    {
                        string checkQuery = "SELECT Status FROM Stocktakes WHERE StocktakeID = @ID";
                        int status;
                        using (SqlCommand cmd = new SqlCommand(checkQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@ID", stocktakeID);
                            object result = cmd.ExecuteScalar();
                            if (result == null)
                                return "error:Không tìm thấy phiếu kiểm kê";
                            status = Convert.ToInt32(result);
                            if (status == 2)
                                return "error:Phiếu đã xác nhận, không thể hủy";
                            if (status == 3)
                                return "error:Phiếu đã bị hủy trước đó";
                        }

                        string updateQuery = @"
                            UPDATE Stocktakes 
                            SET Status = 3, 
                                ConfirmedBy = @ConfirmedBy, 
                                ConfirmedDate = GETDATE(),
                                Notes = ISNULL(Notes, '') + ' | Hủy: ' + @Reason
                            WHERE StocktakeID = @ID";

                        using (SqlCommand cmd = new SqlCommand(updateQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@ID", stocktakeID);
                            cmd.Parameters.AddWithValue("@ConfirmedBy", currentUser);
                            cmd.Parameters.AddWithValue("@Reason", reason);
                            cmd.ExecuteNonQuery();
                        }

                        transaction.Commit();
                        return "success:Đã hủy phiếu kiểm kê";
                    }
                    catch (Exception ex)
                    {
                        AppLogger.LogException("StocktakeService.CancelStocktake", ex);
                        transaction.Rollback();
                        return $"error:{ex.Message}";
                    }
                }
            }
        }

        // ==========================================
        // 13. LẤY CÁC DÒNG CHI TIẾT PHIẾU NHẬP/XUẤT CÒN TỒN ĐỂ ĐIỀU CHỈNH
        // ==========================================
        public string GetBatchSourcesForAdjustment(string productID)
        {
            try
            {
                string query = @"
                    SELECT 
                        'RECEIPT' AS SourceType,
                        rd.ReceiptDetailID AS SourceDetailID,
                        rd.ReceiptID AS SourceID,
                        ib.BatchID,
                        ib.LocationID,
                        l.LocationName,
                        rd.Quantity AS DocQuantity,
                        ib.RemainingQuantity,
                        ib.Quantity AS OriginalQuantity,
                        rd.UnitPrice,
                        r.ReceiptDate AS DocDate
                    FROM InventoryBatch ib
                    INNER JOIN ReceiptDetails rd ON ib.ReceiptDetailID = rd.ReceiptDetailID
                    INNER JOIN Receipts r ON rd.ReceiptID = r.ReceiptID
                    LEFT JOIN Locations l ON ib.LocationID = l.LocationID
                    WHERE ib.ProductID = @ProductID 
                        AND ib.Status = 1 
                        AND ib.RemainingQuantity > 0
                        AND r.Status = 1

                    UNION ALL

                    SELECT 
                        'ISSUE' AS SourceType,
                        id.IssueDetailID AS SourceDetailID,
                        id.IssueID AS SourceID,
                        ib.BatchID,
                        ib.LocationID,
                        l.LocationName,
                        ibd.Quantity AS DocQuantity,
                        ib.RemainingQuantity,
                        ib.Quantity AS OriginalQuantity,
                        ibd.UnitPrice,
                        i.IssueDate AS DocDate
                    FROM InventoryBatch ib
                    INNER JOIN IssueBatchDetails ibd ON ib.BatchID = ibd.BatchID
                    INNER JOIN IssueDetails id ON ibd.IssueDetailID = id.IssueDetailID
                    INNER JOIN Issues i ON id.IssueID = i.IssueID
                    LEFT JOIN Locations l ON ib.LocationID = l.LocationID
                    WHERE ib.ProductID = @ProductID 
                        AND ib.Status = 1 
                        AND ib.RemainingQuantity > 0
                        AND i.Status = 1

                    ORDER BY DocDate ASC, SourceID ASC";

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
                                    sourceType = reader["SourceType"].ToString(),
                                    sourceDetailID = Convert.ToInt32(reader["SourceDetailID"]),
                                    sourceID = reader["SourceID"].ToString(),
                                    batchID = Convert.ToInt32(reader["BatchID"]),
                                    locationID = reader["LocationID"]?.ToString() ?? "",
                                    locationName = reader["LocationName"]?.ToString() ?? "",
                                    docQuantity = Convert.ToInt32(reader["DocQuantity"]),
                                    remainingQuantity = Convert.ToInt32(reader["RemainingQuantity"]),
                                    originalQuantity = Convert.ToInt32(reader["OriginalQuantity"]),
                                    unitPrice = Convert.ToDecimal(reader["UnitPrice"]),
                                    docDate = Convert.ToDateTime(reader["DocDate"]).ToString("dd/MM/yyyy")
                                });
                            }
                            return JsonSerializer.Serialize(list);
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("StocktakeService.GetBatchSourcesForAdjustment", ex);
                return $"error:{ex.Message}";
            }
        }

        // ==========================================
        // 14. ĐIỀU CHỈNH CHỨNG TỪ GỐC (NHẬP/XUẤT)
        // ==========================================
        public string AdjustBatchSource(
            int stocktakeDetailID,
            string sourceType,
            int sourceDetailID,
            int batchID,
            int adjustQuantity,
            string reason)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            if (string.IsNullOrWhiteSpace(reason))
                return "error:Vui lòng nhập lý do điều chỉnh";

            string currentUser = GetCurrentUser();

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlTransaction transaction = conn.BeginTransaction())
                {
                    try
                    {
                        // ==========================================
                        // B1. LẤY THÔNG TIN CHI TIẾT KIỂM KÊ + STATUS PHIẾU
                        // ==========================================
                        string getDetailQuery = @"
                            SELECT sd.StocktakeID, sd.ProductID, sd.LocationID, 
                                   sd.SystemQuantity, sd.ActualQuantity, sd.DifferenceQuantity, sd.CountStatus,
                                   s.Status AS StocktakeStatus
                            FROM StocktakeDetails sd
                            INNER JOIN Stocktakes s ON sd.StocktakeID = s.StocktakeID
                            WHERE sd.StocktakeDetailID = @ID";

                        string stocktakeID = "", productID = "", locationID = "";
                        int systemQty = 0, actualQty = 0, difference = 0, countStatus = 0;
                        int stocktakeStatus = 0;

                        using (SqlCommand cmd = new SqlCommand(getDetailQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@ID", stocktakeDetailID);
                            using (SqlDataReader reader = cmd.ExecuteReader())
                            {
                                if (!reader.Read())
                                    return "error:Không tìm thấy chi tiết kiểm kê";

                                stocktakeID = reader["StocktakeID"].ToString();
                                productID = reader["ProductID"].ToString();
                                locationID = reader["LocationID"]?.ToString() ?? "";
                                systemQty = Convert.ToInt32(reader["SystemQuantity"]);
                                actualQty = reader["ActualQuantity"] != DBNull.Value ? Convert.ToInt32(reader["ActualQuantity"]) : 0;
                                difference = reader["DifferenceQuantity"] != DBNull.Value ? Convert.ToInt32(reader["DifferenceQuantity"]) : 0;
                                countStatus = Convert.ToInt32(reader["CountStatus"]);
                                stocktakeStatus = Convert.ToInt32(reader["StocktakeStatus"]);
                            }
                        }

                        // ⭐ KIỂM TRA STATUS PHIẾU ⭐
                        if (stocktakeStatus == 0)
                            return "error:Phiếu chưa được kiểm đếm, không thể điều chỉnh";
                        if (stocktakeStatus == 2)
                            return "error:Phiếu đã được xác nhận, không thể điều chỉnh";
                        if (stocktakeStatus == 3)
                            return "error:Phiếu đã bị hủy, không thể điều chỉnh";
                        if (stocktakeStatus != 1)
                            return "error:Phiếu không ở trạng thái cho phép điều chỉnh";

                        if (countStatus != 2)
                            return "error:Mặt hàng này không có chênh lệch hoặc đã được xử lý";

                        if (difference == 0)
                            return "error:Không có chênh lệch để điều chỉnh";

                        // ⭐ B2. TỰ ĐỘNG GÁN SỐ LƯỢNG = CHÊNH LỆCH ⭐
                        adjustQuantity = difference;

                        // ==========================================
                        // B3. LẤY THÔNG TIN LÔ HIỆN TẠI
                        // ==========================================
                        string getBatchQuery = @"
                            SELECT RemainingQuantity, Quantity 
                            FROM InventoryBatch
                            WHERE BatchID = @BatchID AND ProductID = @ProductID AND Status = 1";

                        int batchRemaining = 0, batchOriginal = 0;
                        using (SqlCommand cmd = new SqlCommand(getBatchQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@BatchID", batchID);
                            cmd.Parameters.AddWithValue("@ProductID", productID);
                            using (SqlDataReader reader = cmd.ExecuteReader())
                            {
                                if (!reader.Read())
                                    return "error:Lô hàng không tồn tại hoặc không thuộc sản phẩm này";
                                batchRemaining = Convert.ToInt32(reader["RemainingQuantity"]);
                                batchOriginal = Convert.ToInt32(reader["Quantity"]);
                            }
                        }

                        // B4. Validate giảm không vượt tồn lô
                        if (adjustQuantity < 0 && Math.Abs(adjustQuantity) > batchRemaining)
                            return $"error:Số lượng cần giảm ({Math.Abs(adjustQuantity)}) vượt quá tồn lô hiện tại ({batchRemaining}). Vui lòng chọn lô khác!";

                        // ==========================================
                        // B5. CẬP NHẬT DÒNG CHI TIẾT PHIẾU + TỔNG TIỀN PHIẾU
                        // ==========================================
                        if (sourceType == "RECEIPT")
                        {
                            // ⭐ Validate Quantity sau adjust phải > 0
                            string checkQtyQuery = "SELECT Quantity FROM ReceiptDetails WHERE ReceiptDetailID = @DetailID";
                            int currentQty;
                            using (SqlCommand cmd = new SqlCommand(checkQtyQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@DetailID", sourceDetailID);
                                object result = cmd.ExecuteScalar();
                                if (result == null) return "error:Không tìm thấy dòng chi tiết phiếu nhập";
                                currentQty = Convert.ToInt32(result);
                            }

                            if (currentQty + adjustQuantity <= 0)
                                return $"error:Không thể giảm {Math.Abs(adjustQuantity)} vì dòng phiếu nhập chỉ còn {currentQty}. Vui lòng chọn dòng khác!";

                            // ⭐ UPDATE Quantity + TotalPrice
                            string updateReceiptDetail = @"
                                UPDATE ReceiptDetails 
                                SET Quantity = Quantity + @Adjust,
                                    TotalPrice = (Quantity + @Adjust) * UnitPrice
                                WHERE ReceiptDetailID = @DetailID";

                            using (SqlCommand cmd = new SqlCommand(updateReceiptDetail, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@Adjust", adjustQuantity);
                                cmd.Parameters.AddWithValue("@DetailID", sourceDetailID);
                                if (cmd.ExecuteNonQuery() == 0)
                                    return "error:Không tìm thấy dòng chi tiết phiếu nhập";
                            }

                            // ⭐ Cập nhật Receipts.TotalPrice
                            string updateReceiptTotal = @"
                                UPDATE Receipts 
                                SET TotalPrice = ISNULL((
                                        SELECT SUM(rd.TotalPrice) 
                                        FROM ReceiptDetails rd 
                                        WHERE rd.ReceiptID = Receipts.ReceiptID
                                    ), 0)
                                WHERE ReceiptID = (
                                    SELECT ReceiptID FROM ReceiptDetails WHERE ReceiptDetailID = @DetailID
                                )";

                            using (SqlCommand cmd = new SqlCommand(updateReceiptTotal, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@DetailID", sourceDetailID);
                                cmd.ExecuteNonQuery();
                            }
                        }
                        else if (sourceType == "ISSUE")
                        {
                            int issueAdjust = -adjustQuantity;

                            // ⭐ Validate Quantity sau adjust phải > 0
                            string checkQtyQuery = "SELECT Quantity FROM IssueDetails WHERE IssueDetailID = @DetailID";
                            int currentQty;
                            using (SqlCommand cmd = new SqlCommand(checkQtyQuery, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@DetailID", sourceDetailID);
                                object result = cmd.ExecuteScalar();
                                if (result == null) return "error:Không tìm thấy dòng chi tiết phiếu xuất";
                                currentQty = Convert.ToInt32(result);
                            }

                            if (currentQty + issueAdjust <= 0)
                                return $"error:Không thể giảm vì dòng phiếu xuất chỉ còn {currentQty}. Vui lòng chọn dòng khác!";

                            // ⭐ UPDATE IssueBatchDetails (bảng gốc lưu số lượng từng lô)
                            string updateIssueBatchDetail = @"
                                UPDATE IssueBatchDetails 
                                SET Quantity = Quantity + @Adjust
                                WHERE IssueDetailID = @DetailID AND BatchID = @BatchID";

                            using (SqlCommand cmd = new SqlCommand(updateIssueBatchDetail, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@Adjust", issueAdjust);
                                cmd.Parameters.AddWithValue("@DetailID", sourceDetailID);
                                cmd.Parameters.AddWithValue("@BatchID", batchID);
                                if (cmd.ExecuteNonQuery() == 0)
                                    return "error:Không tìm thấy dòng IssueBatchDetails";
                            }

                            // ⭐ UPDATE IssueDetails.Quantity
                            string updateIssueDetail = @"
                                UPDATE IssueDetails 
                                SET Quantity = Quantity + @Adjust
                                WHERE IssueDetailID = @DetailID";

                            using (SqlCommand cmd = new SqlCommand(updateIssueDetail, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@Adjust", issueAdjust);
                                cmd.Parameters.AddWithValue("@DetailID", sourceDetailID);
                                if (cmd.ExecuteNonQuery() == 0)
                                    return "error:Không tìm thấy dòng chi tiết phiếu xuất";
                            }

                            // ⭐ Cập nhật IssueDetails.TotalPrice = SUM(IssueBatchDetails.TotalPrice)
                            string updateIssueDetailTotal = @"
                                UPDATE IssueDetails 
                                SET TotalPrice = ISNULL((
                                        SELECT SUM(ibd.TotalPrice) 
                                        FROM IssueBatchDetails ibd 
                                        WHERE ibd.IssueDetailID = IssueDetails.IssueDetailID
                                    ), 0)
                                WHERE IssueDetailID = @DetailID";

                            using (SqlCommand cmd = new SqlCommand(updateIssueDetailTotal, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@DetailID", sourceDetailID);
                                cmd.ExecuteNonQuery();
                            }

                            // ⭐ Cập nhật Issues.TotalPrice = SUM(IssueDetails.TotalPrice)
                            string updateIssueTotal = @"
                                UPDATE Issues 
                                SET TotalPrice = ISNULL((
                                        SELECT SUM(id.TotalPrice) 
                                        FROM IssueDetails id 
                                        WHERE id.IssueID = Issues.IssueID
                                    ), 0)
                                WHERE IssueID = (
                                    SELECT IssueID FROM IssueDetails WHERE IssueDetailID = @DetailID
                                )";

                            using (SqlCommand cmd = new SqlCommand(updateIssueTotal, conn, transaction))
                            {
                                cmd.Parameters.AddWithValue("@DetailID", sourceDetailID);
                                cmd.ExecuteNonQuery();
                            }
                        }
                        else
                        {
                            return "error:Loại chứng từ không hợp lệ";
                        }

                        // ==========================================
                        // B6. CẬP NHẬT LÔ TƯƠNG ỨNG
                        // ==========================================
                        int newRemaining = batchRemaining + adjustQuantity;
                        int newOriginal = batchOriginal;

                        if (newRemaining > batchOriginal)
                        {
                            newOriginal = newRemaining;
                        }

                        string updateBatchQuery = @"
                            UPDATE InventoryBatch 
                            SET RemainingQuantity = @RemainingQuantity,
                                Quantity = @Quantity,
                                Status = CASE WHEN @RemainingQuantity = 0 THEN 0 ELSE 1 END
                            WHERE BatchID = @BatchID";

                        using (SqlCommand cmd = new SqlCommand(updateBatchQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@RemainingQuantity", newRemaining);
                            cmd.Parameters.AddWithValue("@Quantity", newOriginal);
                            cmd.Parameters.AddWithValue("@BatchID", batchID);
                            cmd.ExecuteNonQuery();
                        }

                        // ==========================================
                        // B7. CẬP NHẬT STOCKTAKEDETAILS → HẾT LỆCH
                        // ==========================================
                        string updateDetailQuery = @"
                            UPDATE StocktakeDetails 
                            SET ActualQuantity = SystemQuantity,
                                CountStatus = 3,
                                CountedBy = @CountedBy,
                                CountedDate = GETDATE(),
                                Notes = ISNULL(Notes, '') + ' | ĐC ' + @SourceType + ' detail#' + CAST(@SourceDetailID AS NVARCHAR) + ' (lô #' + CAST(@BatchID AS NVARCHAR) + '): ' + @Reason
                            WHERE StocktakeDetailID = @ID";

                        using (SqlCommand cmd = new SqlCommand(updateDetailQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@ID", stocktakeDetailID);
                            cmd.Parameters.AddWithValue("@BatchID", batchID);
                            cmd.Parameters.AddWithValue("@SourceType", sourceType);
                            cmd.Parameters.AddWithValue("@SourceDetailID", sourceDetailID);
                            cmd.Parameters.AddWithValue("@CountedBy", currentUser);
                            cmd.Parameters.AddWithValue("@Reason", reason);
                            cmd.ExecuteNonQuery();
                        }

                        // ==========================================
                        // B8. GHI LỊCH SỬ ĐIỀU CHỈNH (CẮT NGẮN REASON NẾU CẦN)
                        // ==========================================
                        string fullReason = $"[{sourceType} #{sourceDetailID} → lô #{batchID}] Tồn lô: {batchRemaining} → {newRemaining}. Lý do: {reason}";
                        if (fullReason.Length > 255)
                            fullReason = fullReason.Substring(0, 252) + "...";

                        string historyQuery = @"
                            INSERT INTO AdjustmentHistory (StocktakeID, ProductID, LocationID, 
                                OldQuantity, NewQuantity, DifferenceQuantity, Reason, AdjustedBy, AdjustedDate)
                            VALUES (@StocktakeID, @ProductID, @LocationID, 
                                @OldQuantity, @NewQuantity, @DifferenceQuantity, @Reason, @AdjustedBy, GETDATE())";

                        using (SqlCommand cmd = new SqlCommand(historyQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@StocktakeID", stocktakeID);
                            cmd.Parameters.AddWithValue("@ProductID", productID);
                            cmd.Parameters.AddWithValue("@LocationID", string.IsNullOrEmpty(locationID) ? (object)DBNull.Value : locationID);
                            cmd.Parameters.AddWithValue("@OldQuantity", batchRemaining);
                            cmd.Parameters.AddWithValue("@NewQuantity", newRemaining);
                            cmd.Parameters.AddWithValue("@DifferenceQuantity", adjustQuantity);
                            cmd.Parameters.AddWithValue("@Reason", fullReason);
                            cmd.Parameters.AddWithValue("@AdjustedBy", currentUser);
                            cmd.ExecuteNonQuery();
                        }

                        // ==========================================
                        // B9. CẬP NHẬT TỔNG TỒN PRODUCTS
                        // ==========================================
                        string updateProductQuery = @"
                            UPDATE Products 
                            SET Quantity = ISNULL((
                                    SELECT SUM(RemainingQuantity) 
                                    FROM InventoryBatch 
                                    WHERE ProductID = Products.ProductID AND Status = 1
                                ), 0),
                                UpdatedDate = GETDATE(),
                                UpdatedBy = @UpdatedBy
                            WHERE ProductID = @ProductID";

                        using (SqlCommand cmd = new SqlCommand(updateProductQuery, conn, transaction))
                        {
                            cmd.Parameters.AddWithValue("@ProductID", productID);
                            cmd.Parameters.AddWithValue("@UpdatedBy", currentUser);
                            cmd.ExecuteNonQuery();
                        }

                        transaction.Commit();
                        return "success:Đã điều chỉnh thành công";
                    }
                    catch (Exception ex)
                    {
                        AppLogger.LogException("StocktakeService.AdjustBatchSource", ex);
                        transaction.Rollback();
                        return $"error:ROLLBACK tại AdjustBatchSource - {ex.Message}";
                    }
                }
            }
        }
    }

    // ==========================================
    // CLASS HỖ TRỢ
    // ==========================================
    public class StocktakeItem
    {
        public string productID { get; set; }
        public string locationID { get; set; }
        public int systemQuantity { get; set; }
        public int? actualQuantity { get; set; }
        public string notes { get; set; }
    }

    public class StocktakeDetailInfo
    {
        public int detailID { get; set; }
        public string productID { get; set; }
        public string locationID { get; set; }
        public int systemQuantity { get; set; }
        public int actualQuantity { get; set; }
        public int difference { get; set; }
    }

    public class CountedItem
    {
        public int stocktakeDetailID { get; set; }
        public int actualQuantity { get; set; }
        public int systemQuantity { get; set; }
        public string notes { get; set; }
    }

    public class BatchAdjust
    {
        public int batchID { get; set; }
        public int remainingQuantity { get; set; }
    }
}