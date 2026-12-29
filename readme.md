Dưới đây là **README.md** viết theo hướng **bàn giao + tài liệu kỹ thuật**, để bạn để lại cho người sau (và cũng là bằng chứng chuyên môn khi ghi CV). Bạn chỉ cần chỉnh lại vài chỗ trong ngoặc `[...]` cho khớp thực tế.

```markdown
# Muro Warehouse – Hệ thống quản lý kho nội bộ

Ứng dụng desktop quản lý kho cho nhà máy, xây dựng bằng WinForms + WebView2 + SQL Server.
Phục vụ nhập/xuất/tồn, kiểm kê, báo cáo, sơ đồ kho và phân quyền người dùng.

## 1. Tổng quan kiến trúc

- **UI Shell**: WinForms (`Form1`) chứa `WebView2` toàn màn hình.
- **Frontend**: HTML/CSS/JS trong `wwwroot/`, tách module theo nghiệp vụ.
- **Cầu nối C# ↔ JS**: `AddHostObjectToScript` cho các service:
  - `LoginHelper`
  - `UserService`
  - `CategoryService`
  - `LocationService`
  - `ProductService`
  - `ReceiptService`
  - `InventoryService`
  - `IssueService`
  - `StocktakeService`
  - `ReportService`
  - `WarehouseMapService`
- **Backend**: C# services + `Microsoft.Data.SqlClient` kết nối SQL Server.
- **Logging**: `AppLogger` ghi file theo ngày tại:
  `%LocalAppData%\QuanLyKho\Logs\app-yyyyMMdd.log`
- **WebView2 user data**:
  `%LocalAppData%\QuanLyKho\WebView2`

## 2. Yêu cầu môi trường

- Windows 10/11
- .NET runtime tương ứng `net10.0-windows` (hoặc `net8.0-windows` nếu hạ framework)
- WebView2 Runtime (cài sẵn hoặc đóng gói kèm)
- SQL Server + database `WarehouseDB` (hoặc tên theo cấu hình thực tế)
- Tài khoản SQL có quyền đọc/ghi database

## 3. Cấu trúc thư mục chính

```
QuanLyKho/
├─ Form1.cs / Form1.Designer.cs   # Shell WinForms + WebView2
├─ Program.cs                     # Entry point + bắt exception toàn cục
├─ AppLogger.cs                   # Ghi log file
├─ LoginHelper.cs                 # Đăng nhập
├─ Helper/                        # UserService, ...
├─ Services/                      # Category, Location, Product, Receipt, Issue, Stocktake, Report, WarehouseMap
├─ Database/                      # Kết nối SQL Server, TestConnection()
└─ wwwroot/
   ├─ index.html
   ├─ style.css
   ├─ mapkho.css
   ├─ assets/logo.png
   ├─ muro.ico
   └─ js/
      ├─ main.js
      ├─ core/ (auth, excel-export, helpers, navigation)
      ├─ data/ (inventory-data)
      └─ modules/ (categories, inventory, issues, locations, products,
                   receipts, reports, stocktakes, users, warehouse-map, warehouse-scale)
```

## 4. Cách chạy

1. Mở solution trong Visual Studio (hoặc `dotnet build`).
2. Kiểm tra `QuanLyKho.csproj`:
   - `TargetFramework` đúng với máy triển khai.
   - `wwwroot\**\*.*` được copy ra output (`PreserveNewest`).
3. Cấu hình connection string SQL Server trong `Database/Database.cs` (hoặc file cấu hình nếu có).
4. Chạy app. Khi khởi động:
   - WebView2 được khởi tạo với user data folder riêng.
   - Host object được đăng ký.
   - `wwwroot/index.html` được load.
   - Kiểm tra kết nối DB chạy nền; nếu lỗi sẽ hiện thông báo và ghi log.

## 5. Phân quyền & phiên đăng nhập

- `Form1.CurrentUser` lưu `(UserID, FullName, IsAdmin)`.
- `SetCurrentUser(...)` gọi khi đăng nhập thành công.
- `ClearCurrentUser()` gọi khi đăng xuất.
- **Lưu ý bảo mật**: cần kiểm tra quyền ở phía C# service (không chỉ dựa vào JS/UI).
  Đề xuất thêm `EnsureLoggedIn()` / `EnsureAdmin()` trong các service thao tác dữ liệu.

## 6. Logging & xử lý lỗi

- `AppLogger.Log(source, message)` và `AppLogger.LogException(source, exception)`.
- Log ghi theo ngày, có lock tránh ghi đồng thời.
- `Program.cs` bắt:
  - `AppDomain.CurrentDomain.UnhandledException`
  - `Application.ThreadException`
  - `TaskScheduler.UnobservedTaskException`
- Khi khởi động lỗi WebView2/DB → ghi log + hiển thị MessageBox.

## 7. Các điểm cần lưu ý khi bàn giao

- [ ] Kiểm tra quyền ở C# service (`EnsureLoggedIn` / `EnsureAdmin`).
- [ ] Xóa hoặc dùng biến `_webViewInitialized` trong `Form1`.
- [ ] Bỏ hardcode tên DB `WarehouseDB` trong thông báo lỗi (đọc từ cấu hình).
- [ ] Cân nhắc hạ `TargetFramework` về `net8.0-windows` (LTS) nếu máy đích không có net10.
- [ ] Kiểm tra WebView2 Runtime trên máy người dùng trước khi khởi tạo.
- [ ] Bổ sung tài liệu nghiệp vụ kho (quy trình nhập/xuất/kiểm kê) do bộ phận kho ban hành — **không phải do IT tự nghĩ**.
- [ ] Xác nhận người có thẩm quyền ký duyệt phiếu/kiểm kê (không để IT ký thay).

## 8. Ghi chú nghiệp vụ (quan trọng)

- App chỉ là **công cụ ghi nhận và tính toán** theo quy trình do bộ phận kho/kế toán ban hành.
- Nếu người dùng không nhập phiếu, app không có dữ liệu để đối chiếu.
- Việc xác nhận số lượng thực tế, ký biên bản kiểm kê, kết luận chênh lệch thuộc trách nhiệm kho/bộ phận sử dụng — không thuộc IT.
- Đề nghị có văn bản quy định bắt buộc nhập app và chế tài (nếu công ty muốn app có hiệu lực).

## 9. Liên hệ / bàn giao

- Người phát triển: [Tên bạn]
- Ngày bàn giao: [dd/mm/yyyy]
- Tài khoản SQL: [gợi ý nơi lưu trữ an toàn, không ghi mật khẩu vào repo]
- Backup dữ liệu: [mô tả lịch backup, nơi lưu]
```


