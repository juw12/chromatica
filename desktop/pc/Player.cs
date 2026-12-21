using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Chromatica — The Pocket Garden")]
[assembly: AssemblyProduct("Chromatica PC Playtest")]
[assembly: AssemblyCompany("Juwen Lie")]
[assembly: AssemblyVersion("4.0.0.5")]
[assembly: AssemblyFileVersion("4.0.0.5")]
[assembly: AssemblyInformationalVersion("4.0.0-preview.5 PC.3")]
[assembly: AssemblyCopyright("Copyright 2026 Juwen Lie")]

namespace Chromatica {
    internal sealed partial class Player : Form {
        internal const string Origin = "https://chromatica.invalid/";
        internal static readonly string AppDir = AppDomain.CurrentDomain.BaseDirectory;
        internal readonly string CheckDir = Path.Combine(AppDir,"playtest-checks");
        readonly WebView2 view = new WebView2();
        readonly Label status = new Label();
        readonly string test;
        readonly string profile;
        readonly byte[] game = Resource("Chromatica.Game");
        CoreWebView2 core;
        bool ready, closing, allowClose, full;
        int outsideRequests;
        Rectangle normal;
        FormWindowState lastWindowState;
        internal int Result = 0;

        static byte[] Resource(string name) {
            using (Stream source = Assembly.GetExecutingAssembly().GetManifestResourceStream(name)) {
                if (source == null) throw new FileNotFoundException("Missing embedded game resource.",name);
                using (var data = new MemoryStream()) {
                    source.CopyTo(data);
                    return data.ToArray();
                }
            }
        }
        protected override bool ShowWithoutActivation { get { return test != null; } }
        Player(string check) {
            test = check;
            // The automated WebView tests must not obscure the desktop or use the player's profile.
            if (test != null) {
                ShowInTaskbar = false;
                Opacity = 0;
            }
            string baseDir = test == null ? Path.Combine(Environment.GetFolderPath(
                Environment.SpecialFolder.LocalApplicationData),"Chromatica","PC-Preview") : CheckDir;
            Directory.CreateDirectory(baseDir);
            profile = Path.Combine(baseDir,"Profile");
            Text = "Chromatica   ·   Nightjar   |   PC Playtest" + (test == null ? "" : "   ·   Test: " + test);
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            BackColor = Color.FromArgb(6,14,32);
            StartPosition = FormStartPosition.CenterScreen;
            AutoScaleMode = AutoScaleMode.None;
            Rectangle screen = Screen.PrimaryScreen.WorkingArea;
            MinimumSize = new Size(Math.Min(880,screen.Width),Math.Min(590,screen.Height));
            ClientSize = new Size(Math.Min(test == null ? 1344 : 1280,Math.Max(800,screen.Width-80)),
                Math.Min(test == null ? 840 : 800,Math.Max(520,screen.Height-110)));
            status.Text = "C H R O M A T I C A\n\nOpening your world…";
            status.Font = new Font("Segoe UI",16,FontStyle.Regular);
            status.TextAlign = ContentAlignment.MiddleCenter;
            status.Dock = DockStyle.Fill;
            status.ForeColor = Color.FromArgb(255,229,174);
            Controls.Add(status);
            view.Dock = DockStyle.Fill;
            view.DefaultBackgroundColor = BackColor;
            Controls.Add(view);
            status.BringToFront();
            FormClosing += CloseAfterSave;
            Shown += Start;
            Deactivate += async delegate { await PauseWorld(); };
            Activated += delegate {
                if (ready && !closing) {
                    core.IsMuted = false;
                    view.Focus();
                }
            };
        }
        async void Start(object sender,EventArgs ev) {
            try {
                CoreWebView2Environment.SetLoaderDllFolderPath(AppDir);
                var env = await CoreWebView2Environment.CreateAsync(null,profile,null);
                await view.EnsureCoreWebView2Async(env);
                core = view.CoreWebView2;
                view.AllowExternalDrop = false;
                var s = core.Settings;
                s.AreDefaultContextMenusEnabled = false;
                s.AreDevToolsEnabled = false;
                s.AreHostObjectsAllowed = false;
                s.IsStatusBarEnabled = false;
                s.AreBrowserAcceleratorKeysEnabled = false;
                s.IsGeneralAutofillEnabled = false;
                s.IsPasswordAutosaveEnabled = false;
                s.IsSwipeNavigationEnabled = false;
                core.NewWindowRequested += (a,b) => { b.Handled = true; };
                core.NavigationStarting += (a,b) => {
                    if (!String.Equals(b.Uri,Origin,StringComparison.Ordinal)) b.Cancel = true;
                };
                core.PermissionRequested += (a,b) => {
                    b.State = CoreWebView2PermissionState.Deny;
                    b.SavesInProfile = false;
                };
                core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
                core.WebResourceRequested += (a,b) => {
                    // No HTTP listener, URL parameters, live site, account or access to local file paths.
                    var uri = b.Request.Uri;
                    if (uri == Origin && b.Request.Method == "GET") {
                        const string headers = "Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\n" +
                            "Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; " +
                            "style-src 'unsafe-inline'; font-src data:; img-src data: blob:; " +
                            "connect-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'\r\n";
                        b.Response = env.CreateWebResourceResponse(new MemoryStream(game,false),200,"OK",headers);
                    } else if (uri.StartsWith("http:") || uri.StartsWith("https:")) {
                        if (!uri.StartsWith(Origin,StringComparison.Ordinal)) outsideRequests++;
                        b.Response = env.CreateWebResourceResponse(new MemoryStream(),404,"Offline","Content-Type: text/plain");
                    }
                };
                core.WebMessageReceived += (a,b) => {
                    if (b.Source != Origin || closing) return;
                    string cmd;
                    try { cmd=b.TryGetWebMessageAsString(); }
                    catch (ArgumentException) { return; }
                    if (cmd == "fullscreen") Fullscreen();
                    if (cmd == "exit") BeginInvoke(new Action(Close));
                };
                core.ProcessFailed += (a,b) => {
                    if (b.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited ||
                        b.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) {
                        if (!closing) Fail("The renderer stopped. Reopen Chromatica to continue from the last save.");
                    }
                };
                await core.AddScriptToExecuteOnDocumentCreatedAsync(Encoding.UTF8.GetString(Resource("Chromatica.Controls")));
                core.NavigationCompleted += Loaded;
                core.Navigate(Origin);
            } catch (Exception error) {
                Fail("Chromatica needs Windows x64, Microsoft Edge WebView2 Runtime and the three supplied libraries. " +
                    "Extract the complete ZIP before starting.\n\n" + error.Message);
            }
        }
        async void Loaded(object sender,CoreWebView2NavigationCompletedEventArgs e) {
            if (!e.IsSuccess) { Fail("Could not open the offline game: " + e.WebErrorStatus); return; }
            ready = true;
            status.Visible = false;
            if (test == null) { view.Focus(); return; }
            core.IsMuted=true;
            try { await Probe(); }
            catch (Exception ex) { Fail(ex.ToString()); }
        }
        void Fullscreen() {
            if (!full) {
                lastWindowState=WindowState;
                normal=WindowState==FormWindowState.Normal ? Bounds : RestoreBounds;
                Rectangle screen=Screen.FromControl(this).Bounds;
                WindowState=FormWindowState.Normal;
                FormBorderStyle=FormBorderStyle.None;
                Bounds=screen;
            } else {
                FormBorderStyle=FormBorderStyle.Sizable;
                Bounds=normal;
                WindowState=lastWindowState;
            }
            full=!full;
            if (test==null) view.Focus();
        }
        async Task PauseWorld() {
            if (!ready || closing || core==null) return;
            try {
                core.IsMuted=true;
                await core.ExecuteScriptAsync("window.ChromaticaPC.pause()");
            } catch (InvalidOperationException) { }
            catch (System.Runtime.InteropServices.COMException) { }
        }
        async void CloseAfterSave(object sender, FormClosingEventArgs e) {
            if (allowClose || !ready || e.CloseReason == CloseReason.WindowsShutDown) return;
            e.Cancel = true;
            if (closing) return;
            closing=true;
            await Task.Yield();
            bool ok=false;
            try {
                Task<string> save=core.ExecuteScriptAsync("window.ChromaticaPC.checkpoint(false)");
                if (await Task.WhenAny(save,Task.Delay(4500))==save) ok=await save=="true";
            } catch (Exception) { ok=false; }
            if (test!=null && !ok) { Fail("Checkpoint refused at window close"); return; }
            if (!ok && MessageBox.Show(this,"This session could not be saved. Quit without saving?",
                "Chromatica",MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.Yes) {
                closing=false;
                return;
            }
            if (test!=null) Record("PASS close checkpoint");
            allowClose=true;
            Close();
        }
        void Fail(string text) {
            Result=1;
            ready=false;
            allowClose=true;
            if (test!=null) Record("FAIL " + text);
            else MessageBox.Show(this,text,"Chromatica",MessageBoxButtons.OK,MessageBoxIcon.Warning);
            if (!IsDisposed) BeginInvoke(new Action(Close));
        }
        [STAThread]
        static int Main(string[] args) {
            string check=null;
            if (args.Length==1 && args[0]=="--verify-first") check="first";
            if (args.Length==1 && args[0]=="--verify-resume") check="resume";
            bool created;
            using (var owned=new Mutex(true,"Local\\Chromatica.PocketGarden."+(check==null?"Player":"Test"),out created)) {
                if (!created) {
                    if (check==null) MessageBox.Show("Chromatica is already open.","Chromatica");
                    return 2;
                }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                try {
                    using (var player=new Player(check)) {
                        Application.Run(player);
                        return player.Result;
                    }
                } catch (Exception ex) {
                    if (check!=null) File.WriteAllText(Path.Combine(AppDir,"verification-error.txt"),ex.ToString());
                    else MessageBox.Show(ex.Message,"Unable to start Chromatica");
                    return 3;
                }
            }
        }
    }
}
