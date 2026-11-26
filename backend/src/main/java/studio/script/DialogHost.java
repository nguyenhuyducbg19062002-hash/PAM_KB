package studio.script;

import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

/**
 * Hộp chọn file / thư mục của Windows, mở NGAY và luôn NỔI TRÊN cửa sổ app.
 * Trước đây mỗi lần chọn phải khởi động PowerShell + nạp WinForms (vài giây) và hộp chọn không có cửa sổ chủ nên bị che.
 * Giờ giữ sẵn một PowerShell -STA chạy nền (khởi động lúc app chạy), WinForms nạp sẵn; mỗi lần chọn chỉ gửi một dòng lệnh.
 * Hộp chọn có cửa sổ chủ vô hình TopMost → luôn nằm trên cùng.
 */
@Component
public class DialogHost {
    private static final String SCRIPT = """
            Add-Type -AssemblyName System.Windows.Forms
            Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public static class Fg { [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e); }'
            [System.Windows.Forms.Application]::EnableVisualStyles()
            [Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
            [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
            while ($true) {
              $line = [Console]::In.ReadLine()
              if ($null -eq $line) { break }
              $parts = $line.Split([char]9)
              $kind = $parts[0]; $init = if ($parts.Length -gt 1) { $parts[1] } else { '' }
              $o = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true; ShowInTaskbar = $false; StartPosition = 'CenterScreen'; Width = 1; Height = 1; Opacity = 0 }
              $o.Show()
              # Windows chặn tiến trình nền giành tiêu điểm: nhấn-nhả Alt giả rồi mới SetForegroundWindow → hộp chọn có tiêu điểm ngay
              [Fg]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [Fg]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
              [Fg]::SetForegroundWindow($o.Handle) | Out-Null; $o.Activate()
              $res = ''
              try {
                if ($kind -eq 'folder') {
                  $d = New-Object System.Windows.Forms.FolderBrowserDialog
                  $d.ShowNewFolderButton = $true
                  if ($init -and (Test-Path -LiteralPath $init)) { $d.SelectedPath = $init }
                  if ($d.ShowDialog($o) -eq 'OK') { $res = $d.SelectedPath }
                } else {
                  $d = New-Object System.Windows.Forms.OpenFileDialog
                  $d.Filter = 'Kich ban (*.md;*.txt;*.docx;*.xlsx)|*.md;*.txt;*.docx;*.xlsx|Tat ca|*.*'
                  if ($init -and (Test-Path -LiteralPath $init)) { $d.InitialDirectory = $init }
                  if ($d.ShowDialog($o) -eq 'OK') { $res = $d.FileName }
                }
              } catch { $res = '' }
              $o.Close(); $o.Dispose()
              [Console]::Out.WriteLine($res)
              [Console]::Out.Flush()
            }
            """;

    private Process proc;
    private BufferedWriter in;
    private BufferedReader out;

    public DialogHost() {
        // khởi động sẵn để lần chọn đầu tiên cũng nhanh (start() không chặn: PowerShell tự nạp WinForms ở tiến trình con)
        try { ensure(); } catch (Exception ignored) {}
    }

    private void ensure() throws Exception {
        if (proc != null && proc.isAlive()) return;
        String enc = Base64.getEncoder().encodeToString(SCRIPT.getBytes(StandardCharsets.UTF_16LE));
        proc = new ProcessBuilder("powershell", "-NoProfile", "-NoLogo", "-STA", "-ExecutionPolicy", "Bypass", "-EncodedCommand", enc)
                .redirectError(ProcessBuilder.Redirect.DISCARD).start();
        in = new BufferedWriter(new OutputStreamWriter(proc.getOutputStream(), StandardCharsets.UTF_8));
        out = new BufferedReader(new InputStreamReader(proc.getInputStream(), StandardCharsets.UTF_8));
    }

    /** kind = "folder" | "file"; trả về đường dẫn đã chọn, "" nếu hủy. */
    public synchronized String choose(String kind, String initial) {
        for (int attempt = 0; attempt < 2; attempt++) {
            try {
                ensure();
                String init = initial == null ? "" : initial.replace("\t", " ").replace("\r", "").replace("\n", "");
                in.write(("file".equals(kind) ? "file" : "folder") + "\t" + init + "\n");
                in.flush();
                String r = out.readLine();
                if (r == null) throw new IllegalStateException("dialog host ended");
                return r.strip();
            } catch (Exception e) {
                if (proc != null) proc.destroyForcibly();
                proc = null;
            }
        }
        return "";
    }
}
