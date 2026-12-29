using Microsoft.Web.WebView2.Core;
using System;
using System.Diagnostics;
using System.IO;
using System.Threading.Tasks;
using System.Text.Json;
using System.Windows.Forms;

namespace QuanLyKho
{
    public partial class Form1 : Form
    {
        private bool _webViewInitialized = false;
        public (string UserID, string FullName, bool IsAdmin)? CurrentUser { get; private set; }

        public void SetCurrentUser(string userID, string fullName, bool isAdmin)
        {
            CurrentUser = (userID, fullName, isAdmin);
        }

        public void ClearCurrentUser()
        {
            CurrentUser = null;
        }

        public Form1()
        {
            InitializeComponent();
            webView21.Source = null;
            webView21.CreationProperties = null;

            string iconPath = Path.Combine(Application.StartupPath, "wwwroot", "muro.ico");
            if (File.Exists(iconPath))
            {
                this.Icon = new Icon(iconPath);
            }
            this.ShowInTaskbar = true;
        }

        private async void Form1_Load(object? sender, EventArgs e)
        {
            try
            {
                // 1. KIỂM TRA VÀ KHỞI TẠO WEBVIEW2 (CHỈ MỘT LẦN DUY NHẤT)
                if (webView21.CoreWebView2 == null)
                {
                    string userDataFolder = Path.Combine(
                        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                        "QuanLyKho",
                        "WebView2"
                    );
                    Directory.CreateDirectory(userDataFolder);

                    // Tối ưu: Tắt các tính năng ngầm của WebView2
                    var options = new CoreWebView2EnvironmentOptions("--disable-background-networking --disable-component-update --disable-sync");
                    var env = await CoreWebView2Environment.CreateAsync(null, userDataFolder, options);

                    // Khởi tạo với môi trường (environment) đã tối ưu
                    await webView21.EnsureCoreWebView2Async(env);
                }

                // 2. ĐĂNG KÝ HOST OBJECT (Chỉ đăng ký khi CoreWebView2 đã sẵn sàng)
                if (webView21.CoreWebView2 != null)
                {
                    webView21.CoreWebView2.AddHostObjectToScript("LoginHelper", new LoginHelper(this));
                    webView21.CoreWebView2.AddHostObjectToScript("UserService", new Helper.UserService(this));
                    webView21.CoreWebView2.AddHostObjectToScript("CategoryService", new Services.CategoryService(this));
                    webView21.CoreWebView2.AddHostObjectToScript("LocationService", new Services.LocationService(this));
                    webView21.CoreWebView2.AddHostObjectToScript("ProductService", new Services.ProductService(this));
                    webView21.CoreWebView2.AddHostObjectToScript("ReceiptService", new Services.ReceiptService(this));
                    webView21.CoreWebView2.AddHostObjectToScript("InventoryService", new Services.InventoryService(this));
                    webView21.CoreWebView2.AddHostObjectToScript("IssueService", new Services.IssueService(this));
                    webView21.CoreWebView2.AddHostObjectToScript("StocktakeService", new Services.StocktakeService(this));
                    webView21.CoreWebView2.AddHostObjectToScript("ReportService", new Services.ReportService(this));
                    webView21.CoreWebView2.AddHostObjectToScript("WarehouseMapService", new Services.WarehouseMapService(this));
                    Debug.WriteLine("✅ Đăng ký host objects thành công.");
                }

                // 3. LOAD FILE HTML LÊN MÀN HÌNH
                string? found = FindIndexFile();
                if (found != null && webView21.CoreWebView2 != null)
                {
                    var uri = new Uri(found).AbsoluteUri;
                    webView21.CoreWebView2.Navigate(uri);
                }
                else if (webView21.CoreWebView2 != null)
                {
                    webView21.CoreWebView2.NavigateToString(GetErrorHtml());
                }

                // 4. KIỂM TRA DATABASE Ở CHẾ ĐỘ NGẦM (Chạy song song, không block giao diện)
                _ = Task.Run(() =>
                {
                    bool dbConnected = Database.Database.TestConnection();
                    if (!dbConnected)
                    {
                        AppLogger.Log("Database", "Không thể kết nối đến cơ sở dữ liệu WarehouseDB.");
                        if (!IsDisposed && IsHandleCreated)
                        {
                            try
                            {
                                this.Invoke((MethodInvoker)delegate
                                {
                                    if (!IsDisposed && !Disposing)
                                    {
                                        MessageBox.Show("Không thể kết nối đến cơ sở dữ liệu WarehouseDB.\nVui lòng kiểm tra lại mạng hoặc SQL Server.",
                                            "Lỗi kết nối", MessageBoxButtons.OK, MessageBoxIcon.Error);
                                    }
                                });
                            }
                            catch (Exception ex)
                            {
                                AppLogger.LogException("Database notification", ex);
                            }
                        }
                    }
                });
            }
            catch (Exception ex)
            {
                AppLogger.LogException("Application startup", ex);
                MessageBox.Show($"Lỗi khởi động hệ thống:\n{ex.Message}", "Lỗi", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private string? FindIndexFile()
        {
            string indexPath = Path.Combine(Application.StartupPath, "wwwroot", "index.html");
            if (File.Exists(indexPath)) return indexPath;
            Debug.WriteLine($"Không tìm thấy index.html: {indexPath}");
            return null;
        }

        private string GetErrorHtml()
        {
            return @"
            <html><body style='font-family:Segoe UI;background:#f5f8fa;display:flex;justify-content:center;align-items:center;height:100vh;'>
                <div style='background:white;padding:40px;border-radius:12px;border:2px solid #e88484;text-align:center;'>
                    <h2 style='color:#e88484;'>📁 Không tìm thấy index.html</h2>
                    <p style='color:#7a8a9a;'>Vui lòng kiểm tra thư mục <strong>wwwroot</strong></p>
                </div>
            </body></html>";
        }

        public void SetUserInfo(string fullName, string role, string userID)
        {
            if (webView21.CoreWebView2 != null)
            {
                webView21.CoreWebView2.ExecuteScriptAsync($@"
                    if (window.updateUserInfo) {{
                        window.updateUserInfo({JsonSerializer.Serialize(fullName)}, {JsonSerializer.Serialize(role)}, {JsonSerializer.Serialize(userID)});
                    }}
                ");
            }
        }

        public void ShowToast(string message, string type = "info")
        {
            if (webView21.CoreWebView2 != null)
            {
                webView21.CoreWebView2.ExecuteScriptAsync($@"
                    if (window.showToast) {{
                        window.showToast({JsonSerializer.Serialize(message)}, {JsonSerializer.Serialize(type)});
                    }}
                ");
            }
        }
    }
}