# PAM Studio — thay bản cũ bằng bản mới khi cập nhật (chạy từ PAM-Studio-Setup.exe).
#   prepare: sao lưu data\, dời mã bản cũ (app\, tools\, mã engine) sang ban-cu-<giờ>\ rồi bộ cài mới chép bản mới vào. Không dời được thì trả mọi thứ về chỗ cũ.
#   finish : bản mới đủ file và chạy được thì bỏ ban-cu-*; không thì trả bản cũ về (mã thoát 1), không có bản cũ để trả thì mã thoát 2.
#   restore: bộ cài bị hủy / hỏng giữa chừng — trả bản cũ về.
#   copy   : bản đang cài nằm ở thư mục (-From) mà bản mới không chạy được: CHÉP data\ và phim sang AppDir, không đụng chỗ cũ. 0 = đủ từng file; 3 = AppDir đã có dự án riêng; 4 = thiếu chỗ trống.
#   moved  : bản mới ở AppDir đã chạy được: khóa bộ gỡ cũ trong -From (bộ gỡ đó xóa cả phim) và để lại lời dặn.
# Mất điện ở bước nào thì lần chạy sau làm tiếp đúng: ban-cu-<giờ>\giai-doan.txt ghi đang ở đâu —
#   dang-doi: mã còn ở app và trong ban-cu đều là bản cũ → chỉ dời về, không xóa gì.
#   da-doi  : bản cũ nằm trọn trong ban-cu → mục nào còn trong ban-cu thì thay vào app.
#   dang-tra: mã chỉ bản mới có đã xóa xong, đang thay từng mục như da-doi.
#   xong    : bản mới đã kiểm đạt → chỉ còn việc xóa ban-cu.
# Không bao giờ đụng data\ và phim đã chạy trong engine (hàm Test-Film). Mọi đường dẫn dùng -LiteralPath: tên thư mục có thể chứa ' [ ].
param([Parameter(Mandatory = $true)][string]$AppDir, [Parameter(Mandatory = $true)][ValidateSet('prepare', 'finish', 'restore', 'copy', 'moved')][string]$Phase, [string]$From = '')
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

function Move-Item1($from, $to) {
  [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($to)) | Out-Null
  for ($n = 0; ; $n++) { # tiến trình vừa tắt có thể còn giữ file một lúc
    try { [IO.Directory]::Move($from, $to); break } catch { if ($n -ge 20) { throw }; Start-Sleep -Milliseconds 250 }
  }
}

function Move-Code($from, $to) {
  foreach ($rel in @(Get-CodeItem $from)) {
    $dst = Join-Path $to $rel
    Move-Item1 (Join-Path $from $rel) $dst
  }
}

function Get-Old { @(Get-ChildItem -LiteralPath $AppDir -Directory -Force | Where-Object { $_.Name -match '^ban-cu-\d{8}-\d{6}$' } | Sort-Object Name) }

function Set-Stage($old, $stage) {
  $f = Join-Path $old 'giai-doan.txt'
  [IO.File]::WriteAllText("$f.tmp", $stage)
  if ([IO.File]::Exists($f)) { [IO.File]::Replace("$f.tmp", $f, [NullString]::Value) } else { [IO.File]::Move("$f.tmp", $f) }
}

function Get-Stage($old) {
  $f = Join-Path $old 'giai-doan.txt'
  if ([IO.File]::Exists($f)) { return [IO.File]::ReadAllText($f) }
  # ban-cu của bộ cài cũ chưa ghi giai đoạn: có mục nằm ở cả hai nơi nghĩa là bản mới đã chép vào
  foreach ($rel in @(Get-CodeItem $old)) { if (Test-Path -LiteralPath (Join-Path $AppDir $rel)) { return 'da-doi' } }
  'dang-doi'
}

function Remove-EmptyEngine($old) {
  $eng = Join-Path $AppDir 'engines'
  if (-not [IO.Directory]::Exists($eng)) { return }
  foreach ($e in @(Get-ChildItem -LiteralPath $eng -Directory -Force)) {
    if (-not (Test-Path -LiteralPath (Join-Path $old "engines\$($e.Name)")) -and -not @(Get-ChildItem -LiteralPath $e.FullName -Force).Count) { Remove-Item -LiteralPath $e.FullName -Force }
  }
}

# mã chỉ bản mới có (không nằm trong ban-cu) — để lại thì lẫn vào bản cũ. Gọi trước khi dời mục nào về.
function Remove-NewOnly($old) {
  $had = @(Get-CodeItem $old)
  $new = @(Get-CodeItem $AppDir | Where-Object { $had -notcontains $_ })
  if (-not [IO.File]::Exists((Join-Path $AppDir 'app\pam-studio.jar'))) { # bản mới chưa chép xong: chưa ai mở được app, không thể có phim trong đó
    foreach ($rel in $new) { Remove-Item -LiteralPath (Join-Path $AppDir $rel) -Recurse -Force }
    Remove-EmptyEngine $old
    return
  }
  # app có thể đã được mở: chỉ xóa đúng file trong danh sách của bản mới, rồi thư mục rỗng
  $list = Join-Path $AppDir 'app\danh-sach-file.txt'
  if (-not [IO.File]::Exists($list)) { return }
  $files = @([IO.File]::ReadAllLines($list) | Where-Object { $_ } | ForEach-Object { ($_ -split "`t", 2)[1] -replace '/', '\' })
  foreach ($rel in $new) {
    foreach ($f in $files) {
      if ($f -ne $rel -and -not $f.StartsWith("$rel\", 'OrdinalIgnoreCase')) { continue }
      $p = Join-Path $AppDir $f
      if ([IO.File]::Exists($p)) { Remove-Item -LiteralPath $p -Force }
    }
    $top = Join-Path $AppDir $rel
    if (-not [IO.Directory]::Exists($top)) { continue }
    foreach ($d in @(Get-ChildItem -LiteralPath $top -Recurse -Directory -Force | ForEach-Object { $_.FullName } | Sort-Object Length -Descending) + $top) {
      if (-not @(Get-ChildItem -LiteralPath $d -Force).Count) { Remove-Item -LiteralPath $d -Force }
    }
  }
  Remove-EmptyEngine $old
}

# trả bản cũ về: chỉ thay những mục có thật trong ban-cu (mục đã trả ở lần chạy trước không còn ở đó nên không bị đụng lại)
function Restore-Old($old) {
  if ((Get-Stage $old) -eq 'da-doi') { Remove-NewOnly $old; Set-Stage $old 'dang-tra' }
  if ((Get-Stage $old) -eq 'dang-tra') {
    foreach ($rel in @(Get-CodeItem $old)) {
      $now = Join-Path $AppDir $rel
      if (Test-Path -LiteralPath $now) { Remove-Item -LiteralPath $now -Recurse -Force }
      Move-Item1 (Join-Path $old $rel) $now
    }
  } else { Move-Code $old $AppDir }
  Remove-Item -LiteralPath $old -Recurse -Force
}

# bản mới đủ file theo danh sách make-package.mjs ghi (cỡ <tab> đường dẫn); phim và data\ không nằm trong phần phải đủ
function Test-Files {
  $list = Join-Path $AppDir 'app\danh-sach-file.txt'
  if (-not [IO.File]::Exists($list)) { return $false }
  foreach ($line in [IO.File]::ReadAllLines($list)) {
    if (-not $line) { continue }
    $size, $rel = $line -split "`t", 2
    $part = $rel -split '/'
    if ($part[0] -eq 'engines' -and $part.Count -gt 2 -and (Test-Film $part[1] $part[2])) { continue }
    $f = New-Object IO.FileInfo (Join-Path $AppDir $rel)
    if (-not $f.Exists -or $f.Length -ne [long]$size) { Write-Output "thieu hoac sai co: $rel" | Out-Host; return $false }
  }
  $true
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
Test-Files
  } catch { $false }
}

# còn file này = phim chép sang chưa xong hoặc app mới chưa chạy được lần nào: chép lại từ đầu không đè mất gì của người dùng
$CopyMark = Join-Path $AppDir 'dang-chep-tu-ban-cu.txt'

# data\ và phim của một bản (đường dẫn tương đối)
function Get-UserItem($base) {
  foreach ($d in Get-ChildItem -LiteralPath $base -Directory -Force) { if ($d.Name -eq 'data' -or $d.Name -match '^backup-data-\d{8}-\d{6}$') { $d.Name } }
  $eng = Join-Path $base 'engines'
  if (-not (Test-Path -LiteralPath $eng)) { return }
  foreach ($e in Get-ChildItem -LiteralPath $eng -Directory -Force) {
    foreach ($i in Get-ChildItem -LiteralPath $e.FullName -Directory -Force) { if (Test-Film $e.Name $i.Name) { "engines\$($e.Name)\$($i.Name)" } }
  }
}

function Get-Size($base) {
  $sum = 0L
  if (Test-Path -LiteralPath $base) { foreach ($rel in @(Get-UserItem $base)) { Get-ChildItem -LiteralPath (Join-Path $base $rel) -Recurse -File -Force -ErrorAction SilentlyContinue | ForEach-Object { $sum += $_.Length } } }
  $sum
}

function Copy-FromOld {
  if (-not (Test-Path -LiteralPath $CopyMark)) {
    if ((Test-Path -LiteralPath $AppDir) -and @(Get-UserItem $AppDir).Count) { return 3 }
    [IO.Directory]::CreateDirectory($AppDir) | Out-Null
    [IO.File]::WriteAllText($CopyMark, $From)
  }
  $free = try { (New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($AppDir))).AvailableFreeSpace } catch { [long]::MaxValue }
  if ((Get-Size $From) - (Get-Size $AppDir) + 1GB -gt $free) { return 4 }
  Write-Host 'Đang chép phim và dữ liệu sang chỗ mới. Đừng đóng cửa sổ này, chép xong nó tự đóng.'
  $skip = Join-Path $From 'data\updates' # bộ cài đã tải
  foreach ($rel in @(Get-UserItem $From)) {
    $arg = (Join-Path $From $rel), (Join-Path $AppDir $rel), '/E', '/COPY:DAT', '/DCOPY:T', '/FFT', '/R:2', '/W:1', '/NP', '/NJH', '/NJS', '/NDL', '/XD', $skip
    & robocopy.exe $arg | Out-Host
    if ($LASTEXITCODE -ge 8) { return 1 }
    & robocopy.exe ($arg + '/L') | Out-Null # so lại: còn file nào khác hay thiếu không
    if ($LASTEXITCODE -ge 8 -or ($LASTEXITCODE -band 1)) { return 1 }
  }
  # cài đặt trỏ về engine nằm trong thư mục cũ thì bỏ, app dùng engine đi kèm (phim đã chép vào đó)
  $set = Join-Path $AppDir 'data\settings.json'
  if ([IO.File]::Exists($set)) {
    $old = [regex]::Escape($From.TrimEnd('\').Replace('\', '\\'))
    [IO.File]::WriteAllText($set, [regex]::Replace([IO.File]::ReadAllText($set), '("pipelineDir"\s*:\s*)"' + $old + '(\\\\[^"]*)?"', '$1""', 'IgnoreCase'))
  }
  0
}

try {
  if ($Phase -eq 'copy') { [Console]::OutputEncoding = [Text.Encoding]::UTF8; exit (Copy-FromOld | Select-Object -Last 1) }
  if ($Phase -eq 'moved') {
    Get-ChildItem -LiteralPath $From -Filter 'unins*.dat' -Force | ForEach-Object { [IO.File]::Move($_.FullName, "$($_.FullName).khong-dung") }
    [IO.File]::WriteAllText((Join-Path $From 'DA-CHUYEN-SANG-CHO-MOI.txt'), "PAM Studio đã chuyển sang: $AppDir`r`nPhim và dự án đã được chép sang đó; bản ở thư mục này vẫn còn nguyên.`r`nMở app mới, xem đủ phim rồi thì có thể tự xóa thư mục này cho đỡ tốn chỗ.`r`n", [Text.Encoding]::UTF8)
    exit 0
  }
  if (-not (Test-Path -LiteralPath $AppDir)) { exit 0 }
  $old = @(Get-Old)
  # việc xóa bản cũ bị cắt ngang ở lần trước: xóa nốt
  foreach ($o in $old) { if ((Get-Stage $o.FullName) -eq 'xong') { Remove-Item -LiteralPath $o.FullName -Recurse -Force } }
  $old = @(Get-Old)
  if ($Phase -eq 'finish') {
    if (Test-Version) {
      if (Test-Path -LiteralPath $CopyMark) { Remove-Item -LiteralPath $CopyMark -Force }
      foreach ($o in $old) { Set-Stage $o.FullName 'xong'; try { Remove-Item -LiteralPath $o.FullName -Recurse -Force } catch { } }
      exit 0
    }
    if (-not $old.Count) { exit 2 }
    Restore-Old $old[-1].FullName
    exit 1
  }
  if ($Phase -eq 'restore') {
    if ($old.Count) { Restore-Old $old[-1].FullName }
    exit 0
  }
  # lần cập nhật trước bị cắt ngang (mất điện): bản mới đã chép đủ thì dùng luôn, không thì lấy lại bản cũ trước khi đi tiếp
  foreach ($o in $old) {
    if ((Get-Stage $o.FullName) -eq 'da-doi' -and (Test-Version)) { Set-Stage $o.FullName 'xong'; Remove-Item -LiteralPath $o.FullName -Recurse -Force }
    else { Restore-Old $o.FullName }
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
  Set-Stage $stage 'dang-doi'
  try { Move-Code $AppDir $stage } catch { Restore-Old $stage; throw }
  Set-Stage $stage 'da-doi'
  exit 0
} catch {
  Write-Output "$_"
  exit 1
}
