# PAM Studio — dọn bản cũ trước khi bộ cài chép bản mới (chạy từ PAM-Studio-Setup.exe khi cập nhật).
# Xóa: mã app (app\), tools\ (java/node/python), mã các engine. GIỮ: data\ (dự án, cài đặt, chi phí; chép thêm một bản vào backup-data-<giờ>\) và phim đã chạy trong engine
# (omni-flash-b\production-*, input-*, work, output, inbox; seedance25\films, seedance25-happywan\films; micro-drama\runs\<phim>).
param([Parameter(Mandatory = $true)][string]$AppDir)
$ErrorActionPreference = 'SilentlyContinue'
if (-not (Test-Path (Join-Path $AppDir 'app\pam-studio.jar'))) { exit 0 }   # không phải thư mục cài PAM Studio → không đụng gì
# 31/12/2026: sao lưu data\ (dự án, cài đặt, sổ chi phí) trước mỗi lần cài đè → backup-data-<giờ>\, giữ 3 bản gần nhất (bỏ data\updates: bộ cài đã tải)
$data = Join-Path $AppDir 'data'
if (Test-Path $data) {
  $bk = Join-Path $AppDir ('backup-data-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
  New-Item -ItemType Directory -Force $bk | Out-Null
  Get-ChildItem $data -Force | Where-Object { $_.Name -ne 'updates' } | Copy-Item -Destination $bk -Recurse -Force
  Get-ChildItem $AppDir -Directory -Filter 'backup-data-*' | Sort-Object Name -Descending | Select-Object -Skip 3 | Remove-Item -Recurse -Force
}
Remove-Item (Join-Path $AppDir 'app'), (Join-Path $AppDir 'tools') -Recurse -Force
$eng = Join-Path $AppDir 'engines'
if (Test-Path $eng) {
  Get-ChildItem $eng -Force | ForEach-Object {
    $e = $_
    if (-not $e.PSIsContainer) { Remove-Item $e.FullName -Force; return }
    Get-ChildItem $e.FullName -Force | ForEach-Object {
      $keep = ($e.Name -eq 'omni-flash-b' -and $_.Name -match '^(production-(?!template$).+|input-.+|work|output|inbox)$') -or
              ($e.Name -match '^seedance25(-happywan)?$' -and $_.Name -eq 'films') -or
              ($e.Name -eq 'micro-drama' -and $_.Name -eq 'runs')
      if (-not $keep) { Remove-Item $_.FullName -Recurse -Force }
    }
  }
}
exit 0
