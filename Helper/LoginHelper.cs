using System;
using System.Runtime.InteropServices;
using Microsoft.Data.SqlClient;
using QuanLyKho.Helper; // Thêm using

namespace QuanLyKho
{
    [ClassInterface(ClassInterfaceType.AutoDual)]
    [ComVisible(true)]
    public class LoginHelper
    {
        private readonly Form1 _form;

        public LoginHelper(Form1 form)
        {
            _form = form;
        }

        public void Logout()
        {
            _form.ClearCurrentUser();
        }

        public string Login(string username, string password)
        {
            try
            {
                using (SqlConnection conn = Database.Database.GetConnection())
                {
                    conn.Open();
                    string query = @"
                SELECT UserID, FullName, IsAdmin, Status, PasswordHash 
                FROM Users 
                WHERE Username = @Username";

                    string userID = null, fullName = null;
                    bool isAdmin = false;
                    int status = 0;
                    string storedHash = null;

                    using (SqlCommand cmd = new SqlCommand(query, conn))
                    {
                        cmd.Parameters.AddWithValue("@Username", username);
                        using (SqlDataReader reader = cmd.ExecuteReader())
                        {
                            if (reader.Read())
                            {
                                storedHash = reader["PasswordHash"].ToString();
                                userID = reader["UserID"].ToString();
                                fullName = reader["FullName"].ToString();
                                isAdmin = Convert.ToBoolean(reader["IsAdmin"]);
                                status = Convert.ToInt32(reader["Status"]);
                            }
                        } // reader đóng tại đây
                    } // command đóng tại đây, nhưng conn vẫn mở

                    if (userID == null)
                        return null; // không tìm thấy user

                    // Kiểm tra mật khẩu
                    if (!PasswordHelper.VerifyPassword(password, storedHash))
                        return null;

                    if (status == 0)
                        return "locked";

                    // Cập nhật LastLoginDate
                    string updateQuery = "UPDATE Users SET LastLoginDate = GETDATE() WHERE UserID = @UserID";
                    using (SqlCommand updateCmd = new SqlCommand(updateQuery, conn))
                    {
                        updateCmd.Parameters.AddWithValue("@UserID", userID);
                        updateCmd.ExecuteNonQuery();
                    }

                    // Set CurrentUser
                    _form.SetCurrentUser(userID, fullName, isAdmin);

                    return $"{{\"userID\":\"{userID}\",\"fullName\":\"{fullName}\",\"isAdmin\":{isAdmin.ToString().ToLower()}}}";
                }
            }
            catch (Exception ex)
            {
                AppLogger.LogException("LoginHelper.Login", ex);
                return $"error:{ex.Message}";
            }
        }
    }
}