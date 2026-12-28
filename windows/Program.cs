using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Security.Cryptography;
using System.Threading;
using System.Windows.Forms;

namespace AxiomDuel {
    static class Program {
        internal const string Title = "公理之外";
        internal const string Product = "Axiom Duel Windows";
        internal static readonly string Self = Assembly.GetExecutingAssembly().Location;
        internal static readonly Version Version = Assembly.GetExecutingAssembly().GetName().Version;
#if VERIFY
        internal static readonly string Home = Path.Combine(Path.GetDirectoryName(Self), "验证目录");
        const string Instance = @"Local\AxiomDuel.Verification";
#else
        internal static readonly string Home = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "AxiomDuel");
        const string Instance = @"Local\AxiomDuel.Windows";
#endif
        internal static readonly string Installed = Path.Combine(Home, "AxiomDuel.exe");
        internal static Stream Resource(string name) {
            var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(name);
            if (stream == null) throw new InvalidDataException(name);
            return stream;
        }

        static bool EqualFiles(string a, string b) {
            using (var hash = SHA256.Create())
            using (var x = File.OpenRead(a))
            using (var y = File.OpenRead(b))
                return Convert.ToBase64String(hash.ComputeHash(x)) == Convert.ToBase64String(hash.ComputeHash(y));
        }

        // Stage in the destination directory, so an interrupted copy never touches the current build.
        internal static void Publish(string path, Action<Stream> write, string verifyAgainst) {
            var temp = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try {
                using (var output = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None)) {
                    write(output);
                    output.Flush(true);
                }
                if (verifyAgainst != null && !EqualFiles(verifyAgainst, temp))
                    throw new IOException("新版文件校验失败。");
                if (!File.Exists(path)) File.Move(temp, path);
                else {
                    // The old process can take a moment to release its executable after Main returns.
                    for (int attempt = 0; ; attempt++) {
                        try { File.Replace(temp, path, null); break; }
                        catch (IOException) { if (attempt >= 24) throw; }
                        catch (UnauthorizedAccessException) { if (attempt >= 24) throw; }
                        Thread.Sleep(100);
                    }
                }
            } finally { if (File.Exists(temp)) File.Delete(temp); }
        }

        internal static void Extract(string name, string path) {
            using (var stream = Resource(name)) {
                if (File.Exists(path)) {
                    using (var hash = SHA256.Create())
                    using (var old = File.OpenRead(path)) {
                        if (Convert.ToBase64String(hash.ComputeHash(old)) ==
                            Convert.ToBase64String(hash.ComputeHash(stream))) return;
                    }
                    stream.Position = 0;
                }
                Publish(path, stream.CopyTo, null);
            }
        }

        internal static bool UpgradeNeeded() {
            if (!File.Exists(Installed)) return true;
            var info = FileVersionInfo.GetVersionInfo(Installed);
            if (info.ProductName != Product) throw new IOException("目标位置已有其他程序，未覆盖。");
            var current = new Version(info.FileMajorPart, info.FileMinorPart, info.FileBuildPart, info.FilePrivatePart);
            return current < Version;
        }

        internal static void Install() {
            Directory.CreateDirectory(Home);
            if (!UpgradeNeeded()) return;
            using (var source = File.OpenRead(Self)) Publish(Installed, source.CopyTo, Self);
        }

        static void StartMenu() {
            try {
                string link = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), Title + ".lnk");
                if (File.Exists(link)) return;
                dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
                dynamic shortcut = shell.CreateShortcut(link);
                shortcut.TargetPath = Installed;
                shortcut.WorkingDirectory = Home;
                shortcut.Save();
            } catch (Exception) { /* A managed desktop may disallow shortcuts. The downloaded EXE still works. */ }
        }

        static bool Enter(Mutex mutex, int timeout) {
            try { return mutex.WaitOne(timeout); }
            catch (AbandonedMutexException) { return true; }
        }

        static void Launch() {
            bool atHome = string.Equals(Self, Installed, StringComparison.OrdinalIgnoreCase);
            using (var gate = new Mutex(false, Instance))
            using (var activate = new EventWaitHandle(false, EventResetMode.AutoReset, Instance + ".Show")) {
                if (!Enter(gate, 0)) {
                    if (atHome || !UpgradeNeeded()) { activate.Set(); return; }
                    // Never terminate a running match. The incoming package waits for normal exit.
                    if (!Enter(gate, Timeout.Infinite)) return;
                }
                try {
                    if (atHome) { RunGame(activate); return; }
                    Install();
                    StartMenu();
                } finally { gate.ReleaseMutex(); }
                Process.Start(new ProcessStartInfo(Installed) { UseShellExecute = false, WorkingDirectory = Home });
            }
        }

        [STAThread]
        static int Main() {
            try {
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                AppDomain.CurrentDomain.AssemblyResolve += delegate(object sender, ResolveEventArgs args) {
                    string name = new AssemblyName(args.Name).Name;
                    if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms") return null;
                    using (var stream = Resource(name + ".dll"))
                    using (var memory = new MemoryStream()) {
                        stream.CopyTo(memory);
                        return Assembly.Load(memory.ToArray());
                    }
                };
#if VERIFY
                Verification.Run();
#else
                Launch();
#endif
                return Environment.ExitCode;
            } catch (Exception e) {
                Error(e);
                return 1;
            }
        }

        internal static void Error(Exception e) {
#if VERIFY
            Console.Error.WriteLine(e);
            Environment.ExitCode = 1;
#else
            MessageBox.Show("启动失败。" + Environment.NewLine + e.GetBaseException().Message, Title,
                MessageBoxButtons.OK, MessageBoxIcon.Error);
#endif
        }

        [MethodImpl(MethodImplOptions.NoInlining)]
        internal static void RunGame(EventWaitHandle activate) {
            string sdk = Path.Combine(Home, Build.Sdk);
            Directory.CreateDirectory(sdk);
            foreach (string name in new[] { "WebView2Loader.dll", "LICENSE.txt", "NOTICE.txt" })
                Extract(name, Path.Combine(sdk, name));
            Extract("credits", Path.Combine(Home, "许可与署名.txt"));
            using (var game = new GameWindow(sdk, activate)) Application.Run(game);
        }
    }
}
