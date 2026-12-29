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
    public class WarehouseMapService
    {
        private readonly Form1 _form;

        public WarehouseMapService(Form1 form)
        {
            _form = form;
        }

        // ==========================================
        // 1. LẤY TỔNG TỒN KHO THEO TỪNG VỊ TRÍ
        //    (dùng để tô màu sơ đồ + hiển thị số)
        // ==========================================
        public string GetLocationSummary()
        {
            string query = @"
                SELECT 
                    ib.LocationID,
                    ISNULL(SUM(ib.RemainingQuantity), 0) AS TotalQty,
                    COUNT(DISTINCT ib.ProductID) AS ProductCount,
                    COUNT(ib.BatchID) AS BatchCount
                FROM InventoryBatch ib
                WHERE ib.Status = 1 
                    AND ib.RemainingQuantity > 0
                    AND ib.LocationID IS NOT NULL
                GROUP BY ib.LocationID";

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
                            totalQty = Convert.ToInt32(reader["TotalQty"]),
                            productCount = Convert.ToInt32(reader["ProductCount"]),
                            batchCount = Convert.ToInt32(reader["BatchCount"])
                        });
                    }
                    return JsonSerializer.Serialize(list);
                }
            }
        }

        // ==========================================
        // 2. LẤY CHI TIẾT TỒN KHO THEO NHIỀU VỊ TRÍ
        //    (dùng khi click vào kệ/khu)
        // ==========================================
        public string GetInventoryByLocations(string locationIdsCsv)
        {
            if (string.IsNullOrWhiteSpace(locationIdsCsv))
                return "[]";

            var ids = locationIdsCsv.Split(',', StringSplitOptions.RemoveEmptyEntries);
            var parameters = new List<SqlParameter>();
            var placeholders = new List<string>();

            for (int i = 0; i < ids.Length; i++)
            {
                string p = $"@Loc{i}";
                placeholders.Add(p);
                parameters.Add(new SqlParameter(p, ids[i].Trim()));
            }

            string query = $@"
                SELECT 
                    ib.LocationID,
                    l.LocationName,
                    ib.ProductID,
                    p.ProductName,
                    p.Unit,
                    ib.BatchID,
                    ib.RemainingQuantity,
                    ib.UnitPrice,
                    ib.ReceivedDate,
                    r.ReceiptID
                FROM InventoryBatch ib
                INNER JOIN Products p ON ib.ProductID = p.ProductID
                LEFT JOIN Locations l ON ib.LocationID = l.LocationID
                LEFT JOIN ReceiptDetails rd ON ib.ReceiptDetailID = rd.ReceiptDetailID
                LEFT JOIN Receipts r ON rd.ReceiptID = r.ReceiptID
                WHERE ib.Status = 1 
                    AND ib.RemainingQuantity > 0
                    AND ib.LocationID IN ({string.Join(",", placeholders)})
                ORDER BY ib.LocationID, ib.ReceivedDate ASC";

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
                                locationID = reader["LocationID"].ToString(),
                                locationName = reader["LocationName"]?.ToString() ?? "",
                                productID = reader["ProductID"].ToString(),
                                productName = reader["ProductName"].ToString(),
                                unit = reader["Unit"]?.ToString() ?? "",
                                batchID = Convert.ToInt32(reader["BatchID"]),
                                quantity = Convert.ToInt32(reader["RemainingQuantity"]),
                                unitPrice = Convert.ToDecimal(reader["UnitPrice"]),
                                receivedDate = Convert.ToDateTime(reader["ReceivedDate"])
                                                  .ToString("dd/MM/yyyy HH:mm"),
                                receiptID = reader["ReceiptID"]?.ToString() ?? ""
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }
    }
}