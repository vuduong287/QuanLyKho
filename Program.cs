namespace QuanLyKho
{
    internal static class Program
    {
        /// <summary>
        ///  The main entry point for the application.
        /// </summary>
        [STAThread]
        static void Main()
        {
            AppDomain.CurrentDomain.UnhandledException += (_, eventArgs) =>
            {
                if (eventArgs.ExceptionObject is Exception exception)
                    AppLogger.LogException("Unhandled application exception", exception);
                else
                    AppLogger.Log("Unhandled application exception", eventArgs.ExceptionObject?.ToString() ?? "Unknown exception");
            };
            Application.ThreadException += (_, eventArgs) =>
                AppLogger.LogException("UI thread exception", eventArgs.Exception);
            TaskScheduler.UnobservedTaskException += (_, eventArgs) =>
            {
                AppLogger.LogException("Unobserved task exception", eventArgs.Exception);
                eventArgs.SetObserved();
            };

            try
            {
                ApplicationConfiguration.Initialize();
                Application.Run(new Form1());
            }
            catch (Exception ex)
            {
                AppLogger.LogException("Application startup", ex);
                MessageBox.Show($"Lỗi khởi động hệ thống:\n{ex.Message}", "Lỗi", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
    }
}