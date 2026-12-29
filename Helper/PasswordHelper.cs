using System;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Text;

namespace QuanLyKho.Helper
{
    public static class PasswordHelper
    {
        public static string HashPassword(string password)
        {
            using (SHA256 sha256 = SHA256.Create())
            {
                byte[] bytes = Encoding.UTF8.GetBytes(password);
                byte[] hashBytes = sha256.ComputeHash(bytes);
                string hash = Convert.ToBase64String(hashBytes);

                // ⭐ In ra Output Window (Debug)
                Debug.WriteLine($"========================================");
                Debug.WriteLine($"🔐 Mật khẩu gốc: {password}");
                Debug.WriteLine($"🔑 Mật khẩu đã băm: {hash}");
                Debug.WriteLine($"========================================");

                return hash;
            }
        }

        public static bool VerifyPassword(string enteredPassword, string storedHash)
        {
            string hashOfEntered = HashPassword(enteredPassword);

            Debug.WriteLine($"🔍 So sánh hash:");
            Debug.WriteLine($"   Nhập vào: {hashOfEntered}");
            Debug.WriteLine($"   Lưu trong DB: {storedHash}");
            Debug.WriteLine($"   Kết quả: {(hashOfEntered == storedHash ? "✅ KHỚP" : "❌ KHÔNG KHỚP")}");

            return hashOfEntered == storedHash;
        }
    }
}