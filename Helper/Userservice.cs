using QuanLyKho.Database;
using QuanLyKho.Helper;
using System;
using System.Collections.Generic;
using Microsoft.Data.SqlClient;
using System.Runtime.InteropServices;
using System.Text.Json;

namespace QuanLyKho.Helper
{
    [ClassInterface(ClassInterfaceType.AutoDual)]
    [ComVisible(true)]
    public class UserService
    {
        private readonly Form1 _form;

        public UserService(Form1 form)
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
        // KIỂM TRA QUYỀN ADMIN CỦA PHIÊN HIỆN TẠI
        // ==========================================
        public bool IsAdmin(string username)
        {
            _ = username;
            return _form?.CurrentUser?.IsAdmin ?? false;
        }

        // ==========================================
        // KIỂM TRA USER CÓ TỒN TẠI KHÔNG
        // ==========================================
        private bool UserExists(string employeeCode, string username)
        {
            string query = "SELECT COUNT(*) FROM Users WHERE UserID = @UserID OR Username = @Username";
            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@UserID", employeeCode);
                    cmd.Parameters.AddWithValue("@Username", username);
                    return (int)cmd.ExecuteScalar() > 0;
                }
            }
        }

        // ==========================================
        // THÊM NGƯỜI DÙNG MỚI (CHỈ ADMIN)
        // ==========================================
        public string AddUser(string employeeCode, string fullName, string username, string password, bool isAdmin)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            if (string.IsNullOrWhiteSpace(employeeCode) ||
                string.IsNullOrWhiteSpace(fullName) ||
                string.IsNullOrWhiteSpace(username) ||
                string.IsNullOrWhiteSpace(password))
            {
                return "error:Vui lòng nhập đầy đủ thông tin";
            }

            if (UserExists(employeeCode, username))
                return "error:Mã nhân viên hoặc tên đăng nhập đã tồn tại";

            string hashedPassword = PasswordHelper.HashPassword(password);

            string query = @"
                INSERT INTO Users (UserID, FullName, Username, PasswordHash, IsAdmin, Status, CreatedDate, CreatedBy)
                VALUES (@UserID, @FullName, @Username, @PasswordHash, @IsAdmin, 1, GETDATE(), @CreatedBy)";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@UserID", employeeCode);
                    cmd.Parameters.AddWithValue("@FullName", fullName);
                    cmd.Parameters.AddWithValue("@Username", username);
                    cmd.Parameters.AddWithValue("@PasswordHash", hashedPassword);
                    cmd.Parameters.AddWithValue("@IsAdmin", isAdmin ? 1 : 0);
                    cmd.Parameters.AddWithValue("@CreatedBy", _form.CurrentUser?.UserID ?? "SYSTEM");

                    int rows = cmd.ExecuteNonQuery();
                    return rows > 0 ? "success" : "error:Không thể thêm người dùng";
                }
            }
        }

        // ==========================================
        // KHÓA TÀI KHOẢN (CHỈ ADMIN)
        // ==========================================
        public string LockUser(string userID)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            if (string.IsNullOrWhiteSpace(userID))
                return "error:Mã nhân viên không hợp lệ";

            if (userID == _form.CurrentUser?.UserID)
                return "error:Bạn không thể khóa tài khoản của chính mình";

            try
            {
                using (SqlConnection conn = Database.Database.GetConnection())
                {
                    conn.Open();

                    // ⭐ Kiểm tra xem tài khoản này có phải Admin không
                    string checkAdminQuery = "SELECT IsAdmin FROM Users WHERE UserID = @UserID";
                    using (SqlCommand cmd = new SqlCommand(checkAdminQuery, conn))
                    {
                        cmd.Parameters.AddWithValue("@UserID", userID);
                        object result = cmd.ExecuteScalar();

                        if (result != null && result != DBNull.Value && Convert.ToBoolean(result))
                        {
                            return "error:Không thể khóa tài khoản Admin!";
                        }
                    }

                    // Nếu không phải Admin thì mới tiến hành khóa
                    string query = "UPDATE Users SET Status = 0 WHERE UserID = @UserID";
                    using (SqlCommand cmd = new SqlCommand(query, conn))
                    {
                        cmd.Parameters.AddWithValue("@UserID", userID);
                        int rows = cmd.ExecuteNonQuery();
                        return rows > 0 ? "success" : "error:Không tìm thấy tài khoản";
                    }
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("UserService.LockUser", ex);
                return $"error:{ex.Message}";
            }
        }

        // ==========================================
        // MỞ KHÓA TÀI KHOẢN (CHỈ ADMIN)
        // ==========================================
        public string UnlockUser(string employeeCode)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            if (string.IsNullOrWhiteSpace(employeeCode))
                return "error:Mã nhân viên không hợp lệ";

            // ⭐ KHÔNG CHO PHÉP MỞ KHÓA CHÍNH MÌNH
            if (employeeCode == _form.CurrentUser?.UserID)
                return "error:Bạn không thể mở khóa tài khoản của chính mình";

            string query = "UPDATE Users SET Status = 1 WHERE UserID = @UserID";
            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@UserID", employeeCode);
                    return cmd.ExecuteNonQuery() > 0 ? "success" : "error:Không tìm thấy người dùng";
                }
            }
        }

        // ==========================================
        // LẤY DANH SÁCH NGƯỜI DÙNG (JSON)
        // ==========================================
        public string GetUsers()
        {
            if (!IsCurrentUserAdmin())
                return "[]";

            string query = "SELECT UserID, FullName, Username, IsAdmin, Status FROM Users ORDER BY CreatedDate DESC";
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
                            userID = reader["UserID"].ToString(),
                            fullName = reader["FullName"].ToString(),
                            username = reader["Username"].ToString(),
                            isAdmin = Convert.ToBoolean(reader["IsAdmin"]),
                            status = Convert.ToInt32(reader["Status"])
                        });
                    }
                    return JsonSerializer.Serialize(list);
                }
            }
        }

        // ==========================================
        // LẤY THÔNG TIN USER THEO MÃ NHÂN VIÊN
        // ==========================================
        public string GetUserByEmployeeCode(string employeeCode)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            string query = "SELECT UserID, FullName, Username, IsAdmin, Status FROM Users WHERE UserID = @UserID";
            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@UserID", employeeCode);
                    using (SqlDataReader reader = cmd.ExecuteReader())
                    {
                        if (reader.Read())
                        {
                            var user = new
                            {
                                userID = reader["UserID"].ToString(),
                                fullName = reader["FullName"].ToString(),
                                username = reader["Username"].ToString(),
                                isAdmin = Convert.ToBoolean(reader["IsAdmin"]),
                                status = Convert.ToInt32(reader["Status"])
                            };
                            return JsonSerializer.Serialize(user);
                        }
                        return "null";
                    }
                }
            }
        }
        // ==========================================
        // ADMIN: SỬA THÔNG TIN TÀI KHOẢN
        // ==========================================
        public string UpdateUser(string employeeCode, string fullName, string username)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            if (string.IsNullOrWhiteSpace(employeeCode))
                return "error:Mã nhân viên không hợp lệ";

            if (string.IsNullOrWhiteSpace(fullName))
                return "error:Họ tên không được để trống";

            if (string.IsNullOrWhiteSpace(username))
                return "error:Tên đăng nhập không được để trống";

            // Kiểm tra username đã tồn tại chưa (trừ chính nó)
            string checkQuery = "SELECT COUNT(*) FROM Users WHERE Username = @Username AND UserID != @UserID";
            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(checkQuery, conn))
                {
                    cmd.Parameters.AddWithValue("@Username", username);
                    cmd.Parameters.AddWithValue("@UserID", employeeCode);
                    int count = (int)cmd.ExecuteScalar();
                    if (count > 0)
                        return "error:Tên đăng nhập đã được sử dụng";
                }

                string query = "UPDATE Users SET FullName = @FullName, Username = @Username WHERE UserID = @UserID";
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@UserID", employeeCode);
                    cmd.Parameters.AddWithValue("@FullName", fullName);
                    cmd.Parameters.AddWithValue("@Username", username);
                    return cmd.ExecuteNonQuery() > 0 ? "success" : "error:Không tìm thấy người dùng";
                }
            }
        }

        // ==========================================
        // ADMIN: RESET MẬT KHẨU (KHÔNG CẦN MẬT KHẨU CŨ)
        // ==========================================
        public string ResetPassword(string employeeCode, string newPassword)
        {
            if (!IsCurrentUserAdmin())
                return "error:Không có quyền thực hiện";

            if (string.IsNullOrWhiteSpace(employeeCode))
                return "error:Mã nhân viên không hợp lệ";

            if (string.IsNullOrWhiteSpace(newPassword) || newPassword.Length < 6)
                return "error:Mật khẩu mới phải có ít nhất 6 ký tự";

            // Không cho reset mật khẩu chính mình
            if (employeeCode == _form.CurrentUser?.UserID)
                return "error:Bạn không thể reset mật khẩu của chính mình";

            string hashedPassword = PasswordHelper.HashPassword(newPassword);
            string query = "UPDATE Users SET PasswordHash = @PasswordHash WHERE UserID = @UserID";

            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(query, conn))
                {
                    cmd.Parameters.AddWithValue("@UserID", employeeCode);
                    cmd.Parameters.AddWithValue("@PasswordHash", hashedPassword);
                    return cmd.ExecuteNonQuery() > 0 ? "success" : "error:Không tìm thấy người dùng";
                }
            }
        }

        // ==========================================
        // NGƯỜI DÙNG: ĐỔI MẬT KHẨU (CẦN MẬT KHẨU CŨ)
        // ==========================================
        public string ChangePassword(string username, string oldPassword, string newPassword)
        {
            _ = username;
            var currentUser = _form.CurrentUser;
            if (!currentUser.HasValue)
                return "error:Vui lòng đăng nhập";

            if (string.IsNullOrWhiteSpace(oldPassword) ||
                string.IsNullOrWhiteSpace(newPassword))
            {
                return "error:Vui lòng nhập đầy đủ thông tin";
            }

            if (newPassword.Length <6)
                return "error:Mật khẩu mới phải có ít nhất 6 ký tự";

            // Kiểm tra mật khẩu cũ của tài khoản đã đăng nhập, không dùng username từ trình duyệt.
            string checkQuery = "SELECT PasswordHash FROM Users WHERE UserID = @UserID";
            using (SqlConnection conn = Database.Database.GetConnection())
            {
                conn.Open();
                using (SqlCommand cmd = new SqlCommand(checkQuery, conn))
                {
                    cmd.Parameters.AddWithValue("@UserID", currentUser.Value.UserID);
                    object result = cmd.ExecuteScalar();
                    if (result == null || result == DBNull.Value)
                        return "error:Không tìm thấy người dùng";

                    string storedHash = result.ToString();
                    if (!PasswordHelper.VerifyPassword(oldPassword, storedHash))
                        return "error:Mật khẩu cũ không đúng";

                    // Cập nhật mật khẩu mới
                    string newHash = PasswordHelper.HashPassword(newPassword);
                    string updateQuery = "UPDATE Users SET PasswordHash = @NewHash WHERE UserID = @UserID";
                    using (SqlCommand updateCmd = new SqlCommand(updateQuery, conn))
                    {
                        updateCmd.Parameters.AddWithValue("@NewHash", newHash);
                        updateCmd.Parameters.AddWithValue("@UserID", currentUser.Value.UserID);
                        return updateCmd.ExecuteNonQuery() > 0 ? "success" : "error:Không thể cập nhật mật khẩu";
                    }
                }
            }
        }

    
    }
}