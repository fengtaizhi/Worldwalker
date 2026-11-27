using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

class TrainerForm : Form
{
    readonly string home;
    string runtime, results, stopFile;
    Process process;
    bool closeAfterStop;
    readonly Button start = new Button { Text = "开始 / 继续训练", AutoSize = true };
    readonly Button stop = new Button { Text = "停止并保存", AutoSize = true, Enabled = false };
    readonly Button report = new Button { Text = "查看测试报告", AutoSize = true };
    readonly Button folder = new Button { Text = "打开训练文件夹", AutoSize = true };
    readonly NumericUpDown workers = new NumericUpDown { Minimum = 1, Maximum = 8, Value = 2, Width = 55 };
    readonly ComboBox mode = new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList, Width = 205 };
    readonly Label state = new Label { Text = "正在准备训练环境…", Dock = DockStyle.Top, Height = 32 };
    readonly RichTextBox log = new RichTextBox { Dock = DockStyle.Fill, ReadOnly = true,
        BackColor = Color.FromArgb(20, 28, 36), ForeColor = Color.Gainsboro,
        Font = new Font("Consolas", 10), BorderStyle = BorderStyle.None };

    public TrainerForm(string directory)
    {
        home = directory;
        Text = "Worldwalker · AI 持续训练器 v2";
        Size = new Size(1050, 620);
        MinimumSize = new Size(680, 400);
        StartPosition = FormStartPosition.CenterScreen;
        Font = new Font("Microsoft YaHei UI", 10);
        var toolbar = new FlowLayoutPanel { Dock = DockStyle.Top, AutoSize = true, Padding = new Padding(6) };
        mode.Items.AddRange(new object[] { "第一章 PvE 综合训练", "固定卡组战斗训练" });
        mode.SelectedIndex = 1;
        toolbar.Controls.Add(mode); toolbar.Controls.Add(start); toolbar.Controls.Add(stop);
        toolbar.Controls.Add(new Label { Text = "训练线程", AutoSize = true, Padding = new Padding(4, 6, 0, 0) });
        toolbar.Controls.Add(workers); toolbar.Controls.Add(report); toolbar.Controls.Add(folder);
        var note = new Label { Dock = DockStyle.Bottom, Height = 55, Padding = new Padding(8),
            Text = "固定卡组模式交替训练魔网、烬契、雪线、树影，每个字段使用三套配比。每个字段每轮保存，每 8 轮更新报告。\n两种模式独立续训；停止会等待当前字段这一轮完成保存。" };
        Controls.Add(log); Controls.Add(state); Controls.Add(toolbar); Controls.Add(note);
        start.Enabled = false;
        start.Click += delegate { StartTraining(); };
        stop.Click += delegate { RequestStop(); };
        mode.SelectedIndexChanged += delegate { if (runtime != null && process == null) SelectMode(); };
        folder.Click += delegate { OpenPath(results ?? home); };
        report.Click += delegate {
            string file = Path.Combine(results ?? home, "report.html");
            if (File.Exists(file)) OpenPath(file);
            else MessageBox.Show("测试报告会在每 8 轮完成后生成。模型与进度在每轮结束时保存。", Text);
        };
        Shown += async delegate {
            try {
                runtime = await Task.Run(() => Program.Extract(home));
                SelectMode();
                start.Enabled = true;
                Append("已加载模型，默认继续固定卡组战斗训练。");
                StartTraining();
            } catch (Exception error) { ShowError(error); }
        };
        FormClosing += delegate(object sender, FormClosingEventArgs e) {
            if (process != null) { e.Cancel = true; closeAfterStop = true; RequestStop(); }
        };
    }

    void Append(string text)
    {
        if (IsDisposed || text == null) return;
        if (InvokeRequired) { BeginInvoke(new Action<string>(Append), text); return; }
        if (log.TextLength > 160000) log.Text = log.Text.Substring(log.TextLength - 80000);
        log.AppendText(DateTime.Now.ToString("HH:mm:ss") + "  " + text + Environment.NewLine);
        log.SelectionStart = log.TextLength; log.ScrollToCaret();
        if (text.StartsWith("Generation")) state.Text = "已保存本轮模型 · " + text;
        if (text.StartsWith("Candidate")) state.Text = "正在训练 · " + text;
        if (text.StartsWith("训练中")) state.Text = text;
        if (text.StartsWith("Held-out")) state.Text = "正在生成独立测试报告 · " + text;
        if (text.StartsWith("已保存")) state.Text = text;
        if (text.StartsWith("正在生成") || text.StartsWith("独立测试")) state.Text = text;
    }

    void SelectMode()
    {
        bool fixedCombat = mode.SelectedIndex == 1;
        results = Path.Combine(home, fixedCombat ? "固定卡组训练记录" : "训练记录");
        Program.SeedResults(runtime, results, fixedCombat);
        stopFile = Path.Combine(results, "stop.request");
        Append("当前模式：" + mode.Text + "；结果目录：" + results);
    }

    void StartTraining()
    {
        if (process != null) return;
        try {
            if (File.Exists(stopFile)) File.Delete(stopFile);
            bool fixedCombat = mode.SelectedIndex == 1;
            string script = fixedCombat ? Path.Combine(runtime, "scripts", "train-fixed-combat.cjs") : Path.Combine(runtime, "pve", "scripts", "train.cjs");
            string args = Program.Quote(script)
                + " --html " + Program.Quote(Path.Combine(runtime, "game.html"))
                + " --out " + Program.Quote(results) + " --continuous --workers " + workers.Value
                + " --stop-file " + Program.Quote(stopFile);
            if (fixedCombat || File.Exists(Path.Combine(results, "checkpoint.json"))) args += " --resume";
            process = new Process { StartInfo = Program.NodeInfo(runtime, args), EnableRaisingEvents = true };
            process.OutputDataReceived += delegate(object sender, DataReceivedEventArgs e) { Append(e.Data); };
            process.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs e) { Append(e.Data); };
            process.Exited += delegate(object sender, EventArgs e) {
                var finished = (Process)sender;
                finished.WaitForExit();
                int code = finished.ExitCode;
                BeginInvoke(new Action(delegate {
                    finished.Dispose(); process = null;
                    start.Enabled = true; stop.Enabled = false; workers.Enabled = true; mode.Enabled = true;
                    state.Text = code == 0 ? "已停止，模型和进度已保存" : "训练异常结束，请查看下方日志；已完成的轮次可恢复";
                    if (closeAfterStop) Close();
                }));
            };
            process.Start(); process.BeginOutputReadLine(); process.BeginErrorReadLine();
            start.Enabled = false; stop.Enabled = true; workers.Enabled = false; mode.Enabled = false;
            state.Text = "正在持续训练…";
            Append("开始持续训练。每 8 轮会自动评估并更新报告。");
        } catch (Exception error) { if (process != null) { process.Dispose(); process = null; } ShowError(error); }
    }

    void RequestStop()
    {
        if (process == null || !stop.Enabled) return;
        File.WriteAllText(stopFile, "stop");
        stop.Enabled = false;
        state.Text = "正在完成本轮并保存，请稍候…";
        Append("已请求安全停止。当前轮结束后自动保存并停止，可能需要几分钟。");
    }
    void ShowError(Exception error) { state.Text = "启动失败"; Append(error.ToString()); MessageBox.Show(error.Message, Text); }
    static void OpenPath(string path) { Process.Start(new ProcessStartInfo(path) { UseShellExecute = true }); }
}

class Program
{
    public static string Quote(string value) { return "\"" + value + "\""; }
    public static ProcessStartInfo NodeInfo(string runtime, string args)
    {
        return new ProcessStartInfo(Path.Combine(runtime, "node.exe"), args) {
            WorkingDirectory = runtime, UseShellExecute = false, CreateNoWindow = true,
            RedirectStandardOutput = true, RedirectStandardError = true,
            StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8
        };
    }
    public static string Extract(string home)
    {
        string runtime = Path.Combine(home, "运行环境-v2");
        string marker = Path.Combine(runtime, "ready");
        if (File.Exists(marker)) return runtime;
        Directory.CreateDirectory(runtime);
        using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
        using (var zip = new ZipArchive(stream, ZipArchiveMode.Read)) {
            foreach (var entry in zip.Entries) {
                string destination = Path.GetFullPath(Path.Combine(runtime, entry.FullName));
                if (!destination.StartsWith(Path.GetFullPath(runtime) + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                    throw new IOException("Invalid package path");
                if (entry.Name.Length == 0) continue;
                Directory.CreateDirectory(Path.GetDirectoryName(destination));
                entry.ExtractToFile(destination, true);
            }
        }
        File.WriteAllText(marker, "1");
        return runtime;
    }
    public static void SeedResults(string runtime, string results, bool fixedCombat)
    {
        Directory.CreateDirectory(results);
        if (!fixedCombat && File.Exists(Path.Combine(results, "checkpoint.json"))) return;
        foreach (string file in Directory.GetFiles(Path.Combine(runtime, fixedCombat ? "initial-fixed" : "initial"))) {
            string target = Path.Combine(results, Path.GetFileName(file));
            if (!File.Exists(target)) File.Copy(file, target);
        }
    }
    [STAThread]
    static int Main(string[] args)
    {
        if (args.Length == 2 && args[0] == "--self-test") {
            try {
                string home = Path.GetFullPath(args[1]);
                string runtime = Extract(home), results = Path.Combine(home, "smoke");
                SeedResults(runtime, Path.Combine(home, "pve-seeded"), false);
                SeedResults(runtime, Path.Combine(home, "fixed-seeded"), true);
                Directory.CreateDirectory(results);
                string command = Quote(Path.Combine(runtime, "pve", "scripts", "train.cjs")) + " --html "
                    + Quote(Path.Combine(runtime, "game.html")) + " --out " + Quote(results)
                    + " --generations 1 --population 4 --train-batch 1 --train-seeds 4 --validation 1 --test 1 --workers 2";
                using (var child = Process.Start(NodeInfo(runtime, command))) {
                    var stdout = child.StandardOutput.ReadToEndAsync();
                    var stderr = child.StandardError.ReadToEndAsync();
                    child.WaitForExit();
                    File.WriteAllText(Path.Combine(home, "self-test.log"), stdout.Result + stderr.Result);
                    return child.ExitCode;
                }
            } catch (Exception error) { File.WriteAllText(Path.Combine(args[1], "self-test-error.txt"), error.ToString()); return 1; }
        }
        string directory = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Worldwalker训练数据");
        bool created;
        using (var mutex = new Mutex(true, "Local\\WorldwalkerPveTrainerV1", out created)) {
            if (!created) { MessageBox.Show("训练器已经在运行，请查看任务栏。", "Worldwalker"); return 0; }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new TrainerForm(directory));
        }
        return 0;
    }
}
