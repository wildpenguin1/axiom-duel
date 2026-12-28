using System;
using System.Drawing;
using System.IO;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace AxiomDuel {
    sealed class GameWindow : Form {
        const string Page = "https://game.axiom.invalid/index.html";
        readonly WebView2 view = new WebView2();
        readonly System.Windows.Forms.Timer activation = new System.Windows.Forms.Timer { Interval = 250 };
        readonly string sdk;
        LocalDuel duel;
        XboxInput xbox = null;
        int pending;
        bool fullscreen;
        Rectangle previous;
        FormWindowState previousState;

        internal GameWindow(string sdk, EventWaitHandle show) {
            this.sdk = sdk;
            Text = Program.Title + "    " + Build.Release + "    ·    F11 全屏";
            Icon = Icon.ExtractAssociatedIcon(Program.Self);
            BackColor = view.DefaultBackgroundColor = Color.FromArgb(8, 15, 32);
            var desk = Screen.PrimaryScreen.WorkingArea;
            int width = Math.Min(1280, Math.Min(desk.Width - 48, (desk.Height - 96) * 16 / 9));
            ClientSize = new Size(width, width * 9 / 16);
            MinimumSize = new Size(656, 410);
            StartPosition = FormStartPosition.CenterScreen;
            view.Dock = DockStyle.Fill;
            Controls.Add(view);
            activation.Tick += delegate {
                if (!show.WaitOne(0)) return;
                if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
                Activate();
                view.Focus();
            };
#if VERIFY
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            Location = new Point(-20000, -20000);
            Opacity = 0;
#endif
            Shown += Open;
            FormClosed += delegate {
                activation.Dispose();
                if (xbox != null) xbox.Dispose();
                Disconnect();
                view.Dispose();
            };
        }

        protected override bool ShowWithoutActivation {
            get {
#if VERIFY
                return true;
#else
                return false;
#endif
            }
        }

        internal void ToggleFullscreen() {
            if (!fullscreen) {
                previousState = WindowState;
                previous = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                var bounds = Screen.FromControl(this).Bounds;
                WindowState = FormWindowState.Normal;
                FormBorderStyle = FormBorderStyle.None;
                Bounds = bounds;
            } else {
                FormBorderStyle = FormBorderStyle.Sizable;
                Bounds = previous;
                WindowState = previousState;
            }
            fullscreen = !fullscreen;
            view.Focus();
        }

        async void Open(object sender, EventArgs args) {
            try {
                CoreWebView2Environment.SetLoaderDllFolderPath(sdk);
                var environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Home, "Profile"));
                if (IsDisposed) return;
                await view.EnsureCoreWebView2Async(environment);
                if (IsDisposed) return;
                var core = view.CoreWebView2;
                core.Settings.AreBrowserAcceleratorKeysEnabled = false;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.AreHostObjectsAllowed = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.Settings.IsPinchZoomEnabled = false;
                core.Settings.IsSwipeNavigationEnabled = false;
                core.NewWindowRequested += (s, e) => e.Handled = true;
                core.NavigationStarting += (s, e) => e.Cancel = e.Uri != Page;
                core.PermissionRequested += (s, e) => e.State = CoreWebView2PermissionState.Deny;
                core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
                core.WebResourceRequested += (s, e) => {
                    if (e.Request.Uri == Page) {
                        e.Response = environment.CreateWebResourceResponse(Program.Resource("game.html"), 200, "OK",
                            "Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\n" +
                            "Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; " +
                            "style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src data: blob:");
                    } else {
                        e.Response = environment.CreateWebResourceResponse(null, 403, "Forbidden", "");
                    }
                };
                foreach (string script in new[] { "bridge.js", "pointer.js", "gamepad.js" }) {
                    using (var source = new StreamReader(Program.Resource(script)))
                        await core.AddScriptToExecuteOnDocumentCreatedAsync(source.ReadToEnd());
                }
                core.WebMessageReceived += OnMessage;
                core.NavigationCompleted += async (s, e) => {
                    try {
                        if (IsDisposed) return;
                        if (!e.IsSuccess) throw new IOException("游戏载入失败 " + e.WebErrorStatus);
#if VERIFY
                        await Verification.Play(this, core);
#else
                        xbox = new XboxInput(this, core.PostWebMessageAsString);
                        view.Focus();
                        await System.Threading.Tasks.Task.Yield();
#endif
                    } catch (Exception ex) { Program.Error(ex); Close(); }
                };
#if VERIFY
                core.IsMuted = true;
#endif
                core.Navigate(Page);
                activation.Start();
            } catch (Exception e) {
                if (IsDisposed) return;
                Program.Error(e is WebView2RuntimeNotFoundException
                    ? new Exception("本机缺少 Microsoft Edge WebView2 运行时，请安装 x64 Evergreen 运行时后重试。")
                    : e);
                Close();
            }
        }

        void Disconnect() {
            if (duel != null) duel.Dispose();
            duel = null;
        }

        void OnMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e) {
            if (e.Source != Page) return;
            string text = e.TryGetWebMessageAsString();
            if (text == "fullscreen") { ToggleFullscreen(); return; }
            if (text == "close") { Disconnect(); return; }
            if (text.StartsWith("send ")) {
                if (duel != null) duel.Send(text.Substring(5));
                return;
            }
            if (!text.StartsWith("open ")) return;
            Disconnect();
            string[] open = text.Split(' ');
            int serial;
            if (open.Length != 3 || !int.TryParse(open[1], out serial)) return;
            LocalDuel link = null;
            link = new LocalDuel(message => {
                int backlog = Interlocked.Increment(ref pending);
                if (backlog > 128) {
                    link.Dispose();
                    message = "error slow";
                }
                try {
                    BeginInvoke((Action)delegate {
                        Interlocked.Decrement(ref pending);
                        if (duel == link && !IsDisposed && !view.IsDisposed)
                            view.CoreWebView2.PostWebMessageAsString(serial + " " + message);
                    });
                } catch (InvalidOperationException) { /* Window has already closed. */ }
            });
            duel = link;
            link.Start(open[2]);
        }
    }
}
