# PAM Studio — thay bản cũ bằng bản mới khi cập nhật (chạy từ PAM-Studio-Setup.exe).
#   prepare: sao lưu data\, dời mã bản cũ (app\, tools\, mã engine) sang ban-cu-<giờ>\ rồi bộ cài mới chép bản mới vào. Không dời được thì trả mọi thứ về chỗ cũ.
#   finish : bản mới chạy được thì bỏ ban-cu-*, không thì trả bản cũ về (mã thoát 1).
#   restore: bộ cài bị hủy / hỏng giữa chừng — trả bản cũ về.
# Không bao giờ đụng data\ và phim đã chạy trong engine (hàm Test-Film). Mọi đường dẫn dùng -LiteralPath: tên thư mục có thể chứa ' [ ].
param([Parameter(Mandatory = $true)][string]$AppDir, [Parameter(Mandatory = $true)][ValidateSet('prepare', 'finish', 'restore')][string]$Phase)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

function Test-Film($engine, $name) {
  ($engine -eq 'omni-flash-b' -and $name -match '^(production-(?!template$).+|input-.+|work|output|inbox)$') -or
  ($engine -match '^seedance25(-happywan)?$' -and $name -eq 'films') -or
  ($engine -eq 'micro-drama' -and $name -eq 'runs')
}

# các mục mã của một bản (đường dẫn tương đối) — mọi thứ khác không phải của bộ cài thì không đụng
function Get-CodeItem($base) {
  foreach ($d in 'app', 'tools') { if (Test-Path -LiteralPath (Join-Path $base $d)) { $d } }
  $eng = Join-Path $base 'engines'
  if (-not (Test-Path -LiteralPath $eng)) { return }
  foreach ($e in Get-ChildItem -LiteralPath $eng -Force) {
    if (-not $e.PSIsContainer) { "engines\$($e.Name)"; continue }
    foreach ($i in Get-ChildItem -LiteralPath $e.FullName -Force) { if (-not (Test-Film $e.Name $i.Name)) { "engines\$($e.Name)\$($i.Name)" } }
  }
}

function Move-Code($from, $to) {
  foreach ($rel in @(Get-CodeItem $from)) {
    $dst = Join-Path $to $rel
    [IO.Directory]::CreateDirectory((Split-Path -Parent $dst)) | Out-Null
    for ($n = 0; ; $n++) { # tiến trình vừa tắt có thể còn giữ file một lúc
      try { [IO.Directory]::Move((Join-Path $from $rel), $dst); break } catch { if ($n -ge 20) { throw }; Start-Sleep -Milliseconds 250 }
    }
  }
}

function Get-Old { @(Get-ChildItem -LiteralPath $AppDir -Directory -Force | Where-Object { $_.Name -match '^ban-cu-\d{8}-\d{6}$' } | Sort-Object Name) }

# trả bản cũ về: mã đang nằm đó (bản mới dở dang) bị thay, từng mục một; mục bản cũ không có thì bỏ
function Restore-Old($old) {
  foreach ($rel in @(Get-CodeItem $AppDir)) { Remove-Item -LiteralPath (Join-Path $AppDir $rel) -Recurse -Force }
  Move-Code $old $AppDir
  Remove-Item -LiteralPath $old -Recurse -Force
}

function Test-Runs($exe, $arg) {
  if (-not (Test-Path -LiteralPath $exe)) { return $false }
  $p = New-Object Diagnostics.ProcessStartInfo $exe, $arg
  $p.UseShellExecute = $false; $p.CreateNoWindow = $true
  $r = [Diagnostics.Process]::Start($p)
  if (-not $r.WaitForExit(30000)) { $r.Kill(); return $false }
  $r.ExitCode -eq 0
}

function Test-Version {
  try {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $z = [IO.Compression.ZipFile]::OpenRead((Join-Path $AppDir 'app\pam-studio.jar'))
    try { if ($z.Entries.Count -eq 0) { return $false } } finally { $z.Dispose() }
    if (-not (Test-Runs (Join-Path $AppDir 'tools\java\bin\java.exe') '-version')) { return $false }
    if (-not (Test-Runs (Join-Path $AppDir 'tools\node\node.exe') '-v')) { return $false }
    @(Get-CodeItem $AppDir | Where-Object { $_ -like 'engines\*\*' }).Count -gt 0
  } catch { $false }
}

try {
  if (-not (Test-Path -LiteralPath $AppDir)) { exit 0 }
  $old = Get-Old
  if ($Phase -eq 'finish') {
    if (Test-Version) { foreach ($o in $old) { try { Remove-Item -LiteralPath $o.FullName -Recurse -Force } catch { } }; exit 0 }
    if ($old.Count) { Restore-Old $old[-1].FullName }
    exit 1
  }
  if ($Phase -eq 'restore') {
    if ($old.Count) { Restore-Old $old[-1].FullName }
    exit 0
  }
  # lần cập nhật trước bị cắt ngang (mất điện): bản đang nằm đó không chạy được thì lấy lại bản cũ trước
  if ($old.Count) {
    if (Test-Version) { foreach ($o in $old) { Remove-Item -LiteralPath $o.FullName -Recurse -Force } } else { Restore-Old $old[-1].FullName }
  }
  if (-not (Test-Path -LiteralPath (Join-Path $AppDir 'app\pam-studio.jar'))) { exit 0 } # cài mới, hoặc không phải thư mục cài PAM Studio
  $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
  # 31/12/2026: sao lưu data\ trước mỗi lần cài đè, giữ 3 bản gần nhất (bỏ data\updates: bộ cài đã tải)
  $data = Join-Path $AppDir 'data'
  if (Test-Path -LiteralPath $data) {
    $bk = Join-Path $AppDir "backup-data-$stamp"
    [IO.Directory]::CreateDirectory($bk) | Out-Null
    foreach ($i in Get-ChildItem -LiteralPath $data -Force) { if ($i.Name -ne 'updates') { Copy-Item -LiteralPath $i.FullName -Destination $bk -Recurse -Force } }
    Get-ChildItem -LiteralPath $AppDir -Directory | Where-Object { $_.Name -match '^backup-data-\d{8}-\d{6}$' } | Sort-Object Name -Descending | Select-Object -Skip 3 |
      ForEach-Object { Remove-Item -LiteralPath $_.FullName -Recurse -Force }
  }
  $stage = Join-Path $AppDir "ban-cu-$stamp"
  [IO.Directory]::CreateDirectory($stage) | Out-Null
  try { Move-Code $AppDir $stage } catch {
    Move-Code $stage $AppDir
    Remove-Item -LiteralPath $stage -Recurse -Force
    throw
  }
  exit 0
} catch {
  Write-Output "$_"
  exit 1
}
