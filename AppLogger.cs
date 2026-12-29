using System.Diagnostics;
using System.IO;

namespace QuanLyKho
{
    internal static class AppLogger
    {
        private static readonly object SyncRoot = new();

        public static void LogException(string source, Exception exception)
        {
            Write(source, exception.ToString());
        }

        public static void Log(string source, string message)
        {
            Write(source, message);
        }

        private static void Write(string source, string message)
        {
            try
            {
                string logDirectory = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "QuanLyKho",
                    "Logs");
                Directory.CreateDirectory(logDirectory);

                string logPath = Path.Combine(logDirectory, $"app-{DateTime.Now:yyyyMMdd}.log");
                string entry = $"[{DateTimeOffset.Now:O}] [{source}] {message}{Environment.NewLine}";
                lock (SyncRoot)
                {
                    File.AppendAllText(logPath, entry);
                }
            }
            catch (Exception loggingException)
            {
                Debug.WriteLine($"Unable to write application log: {loggingException}");
                Debug.WriteLine($"Original log entry [{source}]: {message}");
            }
        }
    }
}
