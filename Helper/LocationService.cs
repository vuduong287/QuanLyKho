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
    public class LocationService
    {
        private readonly Form1 _form;

        public LocationService(Form1 form)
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
        // LẤY DANH SÁCH VỊ TRÍ (JSON)
        // ==========================================
        public string GetLocations()
        {
            string query = "SELECT LocationID, LocationName, Description FROM Locations ORDER BY LocationID";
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
                            locationName = reader["LocationName"].ToString(),
                            description = reader["Description"]?.ToString() ?? ""
                        });
                    }
                    return JsonSerializer.Serialize(list);
                }
            }
        }

        // ==========================================
        // CẬP NHẬT MÔ TẢ VỊ TRÍ (CHỈ ADMIN)
        // ==========================================
        public string UpdateLocation(string locationID, string description)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            if (string.IsNullOrWhiteSpace(locationID))
                return "error:Mã vị trí không hợp lệ";

            string query = "UPDATE Locations SET Description = @Description WHERE LocationID = @LocationID";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@LocationID", locationID);
                    cmd.Parameters.AddWithValue("@Description", description ?? "");

                    int rows = cmd.ExecuteNonQuery();
                    return rows > 0 ? "success" : "error:Không tìm thấy vị trí";
                }
            }
        }
    }
}