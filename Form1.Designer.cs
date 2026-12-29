namespace QuanLyKho
{
    partial class Form1
    {
        /// <summary>
        ///  Required designer variable.
        /// </summary>
        private System.ComponentModel.IContainer components = null;
        private Microsoft.Web.WebView2.WinForms.WebView2 webView21;

        /// <summary>
        ///  Clean up any resources being used.
        /// </summary>
        /// <param name="disposing">true if managed resources should be disposed; otherwise, false.</param>
        protected override void Dispose(bool disposing)
        {
            if (disposing && (components != null))
            {
                components.Dispose();
            }
            base.Dispose(disposing);
        }

        #region Windows Form Designer generated code

        /// <summary>
        ///  Required method for Designer support - do not modify
        ///  the contents of this method with the code editor.
        /// </summary>
        private void InitializeComponent()
        {
            components = new System.ComponentModel.Container();

            // Cấu hình Form
            this.AutoScaleMode = AutoScaleMode.Font;
            this.ClientSize = new Size(800, 450);
            this.Text = "Muro Warehouse - Hệ thống quản lý kho";
            string iconPath = Path.Combine(
                Application.StartupPath,
                "wwwroot",
                "muro.ico"
            );

            if (File.Exists(iconPath))
            {
                this.Icon = new Icon(iconPath);
            }
            this.ShowInTaskbar = true;
            // === THIẾT LẬP FULL MÀN HÌNH ===
            this.WindowState = FormWindowState.Maximized;  // Mở full màn hình
            this.FormBorderStyle = FormBorderStyle.FixedSingle;  // Không cho thay đổi kích thước
            this.MaximizeBox = false;  // Ẩn nút Maximize
            this.MinimizeBox = true;   // Giữ nút Minimize để thu nhỏ
            this.ControlBox = true;    // Giữ nút Close (X)

            // === HOẶC FULL MÀN HÌNH KHÔNG CÓ VIỀN ===
            // this.FormBorderStyle = FormBorderStyle.None;
            // this.WindowState = FormWindowState.Maximized;

            // Thêm WebView2 control
            this.webView21 = new Microsoft.Web.WebView2.WinForms.WebView2();
            ((System.ComponentModel.ISupportInitialize)(this.webView21)).BeginInit();

            this.webView21.Dock = DockStyle.Fill;
            this.webView21.Location = new System.Drawing.Point(0, 0);
            this.webView21.Name = "webView21";
            this.webView21.Size = new System.Drawing.Size(800, 450);
            this.webView21.TabIndex = 0;

            this.Controls.Add(this.webView21);
            this.Load += new System.EventHandler(this.Form1_Load);

            ((System.ComponentModel.ISupportInitialize)(this.webView21)).EndInit();
        }

        #endregion
    }
}