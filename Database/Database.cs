// database.cs
using Microsoft.Data.SqlClient;
using System.Diagnostics;

namespace QuanLyKho.Database
{
    public static class Database
    {
        // ✅ ĐÚNG - dùng @ (verbatim)
        private static readonly string connectionString =
            @"Server=2608-1PTMGK4,1433;Database=WarehouseDB;User Id=warehouse_app;Password=123456;TrustServerCertificate=True;Connect Timeout=5;";

        public static SqlConnection GetConnection()
        {
            return new SqlConnection(connectionString);
        }

        public static bool TestConnection()
        {
            try
            {
                using SqlConnection conn = GetConnection();
                conn.Open();

                Debug.WriteLine("SQL Server: KẾT NỐI THÀNH CÔNG");

                return true;
            }
            catch (Exception ex)
            {
                Debug.WriteLine("SQL Server: KẾT NỐI THẤT BẠI");
                Debug.WriteLine($"Lỗi: {ex.Message}");
                AppLogger.LogException("Database connection", ex);

                return false;
            }
        }
        // Database.cs
        public static bool IsUserAdmin(string username)
        {
            try
            {
                using (SqlConnection conn = GetConnection())
                {
                    conn.Open();
                    string query = "SELECT IsAdmin FROM Users WHERE Username = @Username";
                    using (SqlCommand cmd = new SqlCommand(query, conn))
                    {
                        cmd.Parameters.AddWithValue("@Username", username);
                        object result = cmd.ExecuteScalar();
                        return result != null && result != DBNull.Value && Convert.ToBoolean(result);
                    }
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("Database admin lookup", ex);
                return false;
            }
        }
    }
}