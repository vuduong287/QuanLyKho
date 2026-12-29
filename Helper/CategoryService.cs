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
    public class CategoryService
    {
        private readonly Form1 _form;

        private bool IsCurrentUserAdmin()
        {
            return _form?.CurrentUser?.IsAdmin ?? false;
        }

        public CategoryService(Form1 form)
        {
            _form = form;
        }

        // ==========================================
        // LẤY DANH SÁCH CATEGORIES (JSON)
        // ==========================================
        public string GetCategories()
        {
            string query = "SELECT CategoryID, CategoryName, Description FROM ProductCategories ORDER BY CategoryID";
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
                            categoryName = reader["CategoryName"].ToString(),
                            description = reader["Description"]?.ToString() ?? ""
                        });
                    }
                    return JsonSerializer.Serialize(list);
                }
            }
        }

        // ==========================================
        // CẬP NHẬT DESCRIPTION CHO CATEGORY
        // ==========================================
        public string UpdateCategory(string categoryID, string description)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            if (string.IsNullOrWhiteSpace(categoryID))
                return "error:CategoryID không hợp lệ";

            string query = "UPDATE ProductCategories SET Description = @Description WHERE CategoryID = @CategoryID";
            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@CategoryID", categoryID);
                    cmd.Parameters.AddWithValue("@Description", description ?? "");
                    int rows = cmd.ExecuteNonQuery();
                    return rows > 0 ? "success" : "error:Không tìm thấy CategoryID";
                }
            }
        }
    }
}