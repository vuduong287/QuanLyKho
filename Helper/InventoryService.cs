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
    public class InventoryService
    {
        private readonly Form1 _form;

        public InventoryService(Form1 form)
        {
            _form = form;
        }

        // ==========================================
        // 1. LẤY TỔNG HỢP TỒN KHO TẤT CẢ HÀNG HÓA
        // ==========================================
        public string GetProductInventorySummary(string keyword = null, string statusFilter = null, string locationFilter = null)
        {
            string query = @"
        SELECT 
            p.ProductID,
            p.ProductName,
            p.CategoryID,
            c.CategoryName,
            p.Unit,
            p.LocationID,
            l.LocationName,
            p.UnitPrice,
            ISNULL(SUM(ib.RemainingQuantity), 0) AS TotalQuantity,
            COUNT(ib.BatchID) AS BatchCount,
            MAX(ib.ReceivedDate) AS LastReceivedDate,
            CASE 
                WHEN ISNULL(SUM(ib.RemainingQuantity), 0) > 0 THEN 1 
                ELSE 0 
            END AS InStock
        FROM Products p
        LEFT JOIN InventoryBatch ib ON p.ProductID = ib.ProductID 
            AND ib.Status = 1
            AND ib.RemainingQuantity > 0
        LEFT JOIN Locations l ON p.LocationID = l.LocationID
        LEFT JOIN ProductCategories c ON p.CategoryID = c.CategoryID
        WHERE p.Status = 1";

            var parameters = new List<SqlParameter>();

            // Tìm kiếm theo từ khóa
            if (!string.IsNullOrEmpty(keyword))
            {
                query += @" AND (
            p.ProductID LIKE @Keyword 
            OR p.ProductName LIKE @Keyword 
            OR p.CategoryID LIKE @Keyword
            OR c.CategoryName LIKE @Keyword
            OR l.LocationID LIKE @Keyword
            OR l.LocationName LIKE @Keyword
        )";
                parameters.Add(new SqlParameter("@Keyword", $"%{keyword}%"));
            }

            // ⭐ LỌC THEO VỊ TRÍ (NẾU CÓ) ⭐
            if (!string.IsNullOrEmpty(locationFilter) && locationFilter != "all")
            {
                query += " AND p.LocationID = @LocationID";
                parameters.Add(new SqlParameter("@LocationID", locationFilter));
            }

            query += @" 
        GROUP BY p.ProductID, p.ProductName, p.CategoryID, c.CategoryName, 
                 p.Unit, p.LocationID, l.LocationName, p.UnitPrice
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
                            int totalQty = Convert.ToInt32(reader["TotalQuantity"]);
                            list.Add(new
                            {
                                productID = reader["ProductID"].ToString(),
                                productName = reader["ProductName"].ToString(),
                                categoryID = reader["CategoryID"].ToString(),
                                categoryName = reader["CategoryName"]?.ToString() ?? "",
                                unit = reader["Unit"].ToString(),
                                locationID = reader["LocationID"]?.ToString() ?? "",
                                locationName = reader["LocationName"]?.ToString() ?? "",
                                unitPrice = Convert.ToDecimal(reader["UnitPrice"]),
                                totalQuantity = totalQty,
                                batchCount = Convert.ToInt32(reader["BatchCount"]),
                                lastReceivedDate = reader["LastReceivedDate"] != DBNull.Value ?
                                    Convert.ToDateTime(reader["LastReceivedDate"]).ToString("dd/MM/yyyy HH:mm") : "",
                                inStock = totalQty > 0
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }

        // ==========================================
        // 2. LẤY TỒN KHO THEO LÔ CỦA 1 SẢN PHẨM
        // ==========================================
        public string GetProductBatches(string productID)
        {
            string query = @"
                SELECT 
                    ib.BatchID,
                    ib.ProductID,
                    p.ProductName,
                    ib.LocationID,
                    l.LocationName,
                    ib.Quantity AS OriginalQuantity,
                    ib.RemainingQuantity,
                    ib.UnitPrice,
                    ib.ReceivedDate,
                    ib.Status,
                    rd.ReceiptID
                FROM InventoryBatch ib
                INNER JOIN Products p ON ib.ProductID = p.ProductID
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
                                productID = reader["ProductID"].ToString(),
                                productName = reader["ProductName"].ToString(),
                                locationID = reader["LocationID"].ToString(),
                                locationName = reader["LocationName"]?.ToString() ?? "",
                                originalQuantity = Convert.ToInt32(reader["OriginalQuantity"]),
                                remainingQuantity = Convert.ToInt32(reader["RemainingQuantity"]),
                                unitPrice = Convert.ToDecimal(reader["UnitPrice"]),
                                receivedDate = Convert.ToDateTime(reader["ReceivedDate"]).ToString("dd/MM/yyyy HH:mm"),
                                receiptID = reader["ReceiptID"].ToString(),
                                status = Convert.ToInt32(reader["Status"])
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }

        // ==========================================
        // 3. LẤY TỒN KHO THEO VỊ TRÍ
        // ==========================================
        public string GetStockByLocation(string locationID = null)
        {
            string query = @"
                SELECT 
                    p.ProductID,
                    p.ProductName,
                    ib.LocationID,
                    l.LocationName,
                    ISNULL(SUM(ib.RemainingQuantity), 0) AS TotalQuantity,
                    COUNT(ib.BatchID) AS BatchCount
                FROM Products p
                LEFT JOIN InventoryBatch ib ON p.ProductID = ib.ProductID 
                    AND ib.RemainingQuantity > 0 AND ib.Status = 1
                LEFT JOIN Locations l ON ib.LocationID = l.LocationID
                WHERE p.Status = 1";

            var parameters = new List<SqlParameter>();

            if (!string.IsNullOrEmpty(locationID))
            {
                query += " AND ib.LocationID = @LocationID";
                parameters.Add(new SqlParameter("@LocationID", locationID));
            }

            query += @"
                GROUP BY p.ProductID, p.ProductName, ib.LocationID, l.LocationName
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
                                locationID = reader["LocationID"]?.ToString() ?? "",
                                locationName = reader["LocationName"]?.ToString() ?? "",
                                totalQuantity = Convert.ToInt32(reader["TotalQuantity"]),
                                batchCount = Convert.ToInt32(reader["BatchCount"])
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }

        // ==========================================
        // 4. KIỂM TRA TỒN KHO CỦA 1 SẢN PHẨM
        // ==========================================
        public string CheckStock(string productID, string locationID = null)
        {
            string query = @"
                SELECT 
                    ISNULL(SUM(RemainingQuantity), 0) AS TotalStock,
                    COUNT(BatchID) AS BatchCount,
                    MIN(ReceivedDate) AS OldestBatch,
                    MAX(ReceivedDate) AS NewestBatch
                FROM InventoryBatch
                WHERE ProductID = @ProductID 
                    AND RemainingQuantity > 0 
                    AND Status = 1";

            var parameters = new List<SqlParameter>();
            parameters.Add(new SqlParameter("@ProductID", productID));

            if (!string.IsNullOrEmpty(locationID))
            {
                query += " AND LocationID = @LocationID";
                parameters.Add(new SqlParameter("@LocationID", locationID));
            }

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    foreach (var param in parameters)
                        cmd.Parameters.Add(param);

                    using (SqlDataReader reader = cmd.ExecuteReader())
                    {
                        if (reader.Read())
                        {
                            return JsonSerializer.Serialize(new
                            {
                                totalStock = Convert.ToInt32(reader["TotalStock"]),
                                batchCount = Convert.ToInt32(reader["BatchCount"]),
                                oldestBatch = reader["OldestBatch"] != DBNull.Value ?
                                    Convert.ToDateTime(reader["OldestBatch"]).ToString("dd/MM/yyyy HH:mm") : "",
                                newestBatch = reader["NewestBatch"] != DBNull.Value ?
                                    Convert.ToDateTime(reader["NewestBatch"]).ToString("dd/MM/yyyy HH:mm") : ""
                            });
                        }
                        return "null";
                    }
                }
            }
        }
    }
}