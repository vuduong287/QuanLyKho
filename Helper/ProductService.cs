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
    public class ProductService
    {
        private readonly Form1 _form;

        public ProductService(Form1 form)
        {
            _form = form;
        }

        // ==========================================
        // KIỂM TRA QUYỀN ADMIN
        // ==========================================
        private bool IsCurrentUserAdmin()
        {
            return _form?.CurrentUser?.IsAdmin ?? false;
        }

        // ==========================================
        // LẤY DANH SÁCH HÀNG HÓA
        // ==========================================
        public string GetProducts()
        {
            string query = @"
                SELECT 
                    p.ProductID,
                    p.ProductName,
                    p.CategoryID, 
                    c.CategoryName AS Category,
                    p.Color,
                    p.Unit,
                    p.LocationID,
                    l.LocationName AS Location,
                    p.UnitPrice,
                    p.Description,
                    p.Status,
                    p.UpdatedDate,
                    p.UpdatedBy
                FROM Products p
                LEFT JOIN ProductCategories c ON p.CategoryID = c.CategoryID
                LEFT JOIN Locations l ON p.LocationID = l.LocationID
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
                            categoryID = reader["CategoryID"].ToString(),
                            category = reader["Category"]?.ToString() ?? "",
                            color = reader["Color"]?.ToString() ?? "",
                            unit = reader["Unit"].ToString(),
                            locationID = reader["LocationID"]?.ToString() ?? "",
                            location = reader["Location"]?.ToString() ?? "",
                            unitPrice = Convert.ToDecimal(reader["UnitPrice"]),
                            description = reader["Description"]?.ToString() ?? "",
                            status = Convert.ToInt32(reader["Status"]),
                            statusText = Convert.ToInt32(reader["Status"]) == 1 ? "Đang dùng" : "Tạm ngưng",
                            updatedDate = reader["UpdatedDate"] != DBNull.Value ? Convert.ToDateTime(reader["UpdatedDate"]).ToString("dd/MM/yyyy HH:mm") : "",
                            updatedBy = reader["UpdatedBy"]?.ToString() ?? ""
                        });
                    }
                    return JsonSerializer.Serialize(list);
                }
            }
        }

        // ==========================================
        // LẤY HÀNG HÓA THEO LOẠI
        // ==========================================
        public string GetProductsByCategory(string categoryID)
        {
            string query = @"
                SELECT 
                    p.ProductID,
                    p.ProductName,
                    c.CategoryName AS Category,
                    p.Color,
                    p.Unit,
                    p.LocationID,
                    l.LocationName AS Location,
                    p.UnitPrice,
                    p.Description,
                    p.Status,
                    p.UpdatedDate,
                    p.UpdatedBy
                FROM Products p
                LEFT JOIN ProductCategories c ON p.CategoryID = c.CategoryID
                LEFT JOIN Locations l ON p.LocationID = l.LocationID
                WHERE p.CategoryID = @CategoryID
                ORDER BY p.ProductID";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@CategoryID", categoryID);
                    using (SqlDataReader reader = cmd.ExecuteReader())
                    {
                        var list = new List<object>();
                        while (reader.Read())
                        {
                            list.Add(new
                            {
                                productID = reader["ProductID"].ToString(),
                                productName = reader["ProductName"].ToString(),
                                category = reader["Category"]?.ToString() ?? "",
                                color = reader["Color"]?.ToString() ?? "",
                                unit = reader["Unit"].ToString(),
                                locationID = reader["LocationID"]?.ToString() ?? "",
                                location = reader["Location"]?.ToString() ?? "",
                                unitPrice = Convert.ToDecimal(reader["UnitPrice"]),
                                description = reader["Description"]?.ToString() ?? "",
                                status = Convert.ToInt32(reader["Status"]),
                                statusText = Convert.ToInt32(reader["Status"]) == 1 ? "Đang dùng" : "Ngừng dùng",
                                updatedDate = reader["UpdatedDate"] != DBNull.Value ? Convert.ToDateTime(reader["UpdatedDate"]).ToString("dd/MM/yyyy HH:mm") : "",
                                updatedBy = reader["UpdatedBy"]?.ToString() ?? ""
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }

        // ==========================================
        // TÌM KIẾM HÀNG HÓA
        // ==========================================
        public string SearchProducts(string keyword)
        {
            string query = @"
                SELECT 
                    p.ProductID,
                    p.ProductName,
                    c.CategoryName AS Category,
                    p.Color,
                    p.Unit,
                    p.LocationID,
                    l.LocationName AS Location,
                    p.UnitPrice,
                    p.Description,
                    p.Status,
                    p.UpdatedDate,
                    p.UpdatedBy
                FROM Products p
                LEFT JOIN ProductCategories c ON p.CategoryID = c.CategoryID
                LEFT JOIN Locations l ON p.LocationID = l.LocationID
                WHERE p.ProductID LIKE @Keyword 
                   OR p.ProductName LIKE @Keyword 
                   OR p.Color LIKE @Keyword
                   OR c.CategoryName LIKE @Keyword
                ORDER BY p.ProductID";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@Keyword", "%" + keyword + "%");
                    using (SqlDataReader reader = cmd.ExecuteReader())
                    {
                        var list = new List<object>();
                        while (reader.Read())
                        {
                            list.Add(new
                            {
                                productID = reader["ProductID"].ToString(),
                                productName = reader["ProductName"].ToString(),
                                category = reader["Category"]?.ToString() ?? "",
                                color = reader["Color"]?.ToString() ?? "",
                                unit = reader["Unit"].ToString(),
                                locationID = reader["LocationID"]?.ToString() ?? "",
                                location = reader["Location"]?.ToString() ?? "",
                                unitPrice = Convert.ToDecimal(reader["UnitPrice"]),
                                description = reader["Description"]?.ToString() ?? "",
                                status = Convert.ToInt32(reader["Status"]),
                                statusText = Convert.ToInt32(reader["Status"]) == 1 ? "Đang dùng" : "Ngừng dùng",
                                updatedDate = reader["UpdatedDate"] != DBNull.Value ? Convert.ToDateTime(reader["UpdatedDate"]).ToString("dd/MM/yyyy HH:mm") : "",
                                updatedBy = reader["UpdatedBy"]?.ToString() ?? ""
                            });
                        }
                        return JsonSerializer.Serialize(list);
                    }
                }
            }
        }
        // ==========================================
        // LẤY DANH SÁCH VỊ TRÍ (CHO DROPDOWN)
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
        // LẤY DANH SÁCH LOẠI HÀNG (CHO DROPDOWN)
        // ==========================================
        public string GetCategoriesForDropdown()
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
        // SỬA HÀNG HÓA (CHỈ ADMIN)
        // ==========================================
        public string UpdateProduct(string productID, string productName, string categoryID,
                                     string unit, string locationID, string color, string description)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            if (string.IsNullOrWhiteSpace(productID))
                return "error:Mã hàng không hợp lệ";

            if (string.IsNullOrWhiteSpace(productName))
                return "error:Tên hàng không được để trống";

            if (string.IsNullOrWhiteSpace(unit))
                return "error:Đơn vị tính không được để trống";

            if (string.IsNullOrWhiteSpace(categoryID))
                return "error:Loại hàng không được để trống";


            string query = @"
        UPDATE Products 
        SET ProductName = @ProductName,
            CategoryID = @CategoryID,
            Unit = @Unit,
            LocationID = @LocationID,
            Color = @Color,
            Description = @Description, 
            UpdatedDate = GETDATE(),
            UpdatedBy = @UpdatedBy
        WHERE ProductID = @ProductID";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@ProductID", productID);
                    cmd.Parameters.AddWithValue("@ProductName", productName);
                    cmd.Parameters.AddWithValue("@CategoryID", categoryID);
                    cmd.Parameters.AddWithValue("@Unit", unit);
                    cmd.Parameters.AddWithValue("@LocationID", string.IsNullOrEmpty(locationID) ? (object)DBNull.Value : locationID);
                    cmd.Parameters.AddWithValue("@Color", string.IsNullOrEmpty(color) ? (object)DBNull.Value : color);
                    cmd.Parameters.AddWithValue("@Description", description ?? "");
                    cmd.Parameters.AddWithValue("@UpdatedBy", _form.CurrentUser?.UserID ?? "SYSTEM");

                    return cmd.ExecuteNonQuery() > 0 ? "success" : "error:Không tìm thấy hàng hóa";
                }
            }
        }
        // ==========================================
        // THÊM HÀNG HÓA MỚI (CHO CẢ NHÂN VIÊN)
        // ==========================================
        public string AddProductQuick(string productID, string productName, string categoryID,
                                       string unit, string locationID, string color)
        {
            if (!_form.CurrentUser.HasValue)
                return "error:Vui lòng đăng nhập";

            if (string.IsNullOrWhiteSpace(productID))
                return "error:Mã hàng không được để trống";

            if (string.IsNullOrWhiteSpace(productName))
                return "error:Tên hàng không được để trống";

            if (string.IsNullOrWhiteSpace(categoryID))
                return "error:Vui lòng chọn loại hàng";

            if (string.IsNullOrWhiteSpace(unit))
                return "error:Đơn vị tính không được để trống";

            // Kiểm tra trùng mã
            string checkQuery = "SELECT COUNT(*) FROM Products WHERE ProductID = @ProductID";
            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(checkQuery, conn))
                {
                    cmd.Parameters.AddWithValue("@ProductID", productID);
                    int count = (int)cmd.ExecuteScalar();
                    if (count > 0)
                        return "error:Mã hàng đã tồn tại";
                }

                // Thêm sản phẩm mới (Status = 1, Quantity = 0)
                string query = @"
            INSERT INTO Products (ProductID, ProductName, CategoryID, Unit, LocationID, 
                                  Color, UnitPrice, Quantity, Description, Status, CreatedDate, CreatedBy)
            VALUES (@ProductID, @ProductName, @CategoryID, @Unit, @LocationID, 
                    @Color, 0, 0, '', 1, GETDATE(), @CreatedBy)";

                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@ProductID", productID);
                    cmd.Parameters.AddWithValue("@ProductName", productName);
                    cmd.Parameters.AddWithValue("@CategoryID", categoryID);
                    cmd.Parameters.AddWithValue("@Unit", unit);
                    cmd.Parameters.AddWithValue("@LocationID", string.IsNullOrEmpty(locationID) ? (object)DBNull.Value : locationID);
                    cmd.Parameters.AddWithValue("@Color", string.IsNullOrEmpty(color) ? (object)DBNull.Value : color);
                    cmd.Parameters.AddWithValue("@CreatedBy", _form.CurrentUser?.UserID ?? "SYSTEM");

                    int rows = cmd.ExecuteNonQuery();
                    return rows > 0 ? "success" : "error:Không thể thêm hàng hóa";
                }
            }
        }
        // ==========================================
        // NGỪNG / KÍCH HOẠT HÀNG HÓA (CHỈ ADMIN)
        // ==========================================
        public string ToggleProductStatus(string productID, int status)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            string query = @"
                UPDATE Products 
                SET Status = @Status,
                    UpdatedDate = GETDATE(),
                    UpdatedBy = @UpdatedBy
                WHERE ProductID = @ProductID";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@ProductID", productID);
                    cmd.Parameters.AddWithValue("@Status", status);
                    cmd.Parameters.AddWithValue("@UpdatedBy", _form.CurrentUser?.UserID ?? "SYSTEM");
                    return cmd.ExecuteNonQuery() > 0 ? "success" : "error:Không tìm thấy hàng hóa";
                }
            }
        }
    }
}