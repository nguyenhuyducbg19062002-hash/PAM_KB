@echo off
rem Cap nhat PAM Studio: TU TAT app dang mo (ca cua so, Claude dang chay), thay app\pam-studio.jar bang app\pam-studio.jar.new
rem (giu ban cu .bak-<ngay gio>), roi mo lai app. Tac vu dang chay bi dung - mo lai du an bam Tiep tuc / nhap lai (phan da xong duoc dung lai).
rem Chi tat tien trinh java/javaw chay dung file jar nay (khong theo cong) nen Script-Studio-2 dang mo khong anh huong.
setlocal
set "D=%~dp0app"
if not exist "%D%\pam-studio.jar.new" (
  echo Khong co ban moi ^(app\pam-studio.jar.new^). Khong can cap nhat.
  pause
  exit /b 0
)
powershell -NoProfile -Command "$j=[IO.Path]::GetFullPath('%D%\pam-studio.jar'); $f={ @(Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq 'javaw.exe' -or $_.Name -eq 'java.exe') -and $_.CommandLine -and $_.CommandLine.Contains($j) }) }; $p=& $f; if (-not $p.Count) { exit 0 }; Write-Host 'Dang tat PAM Studio...'; try { Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:8097/api/quit' -TimeoutSec 5 | Out-Null } catch {}; for ($i=0; $i -lt 15 -and (& $f).Count; $i++) { Start-Sleep 1 }; foreach ($x in (& $f)) { taskkill /T /F /PID $x.ProcessId | Out-Null }; Start-Sleep 2; if ((& $f).Count) { exit 1 }"
if errorlevel 1 (
  echo Khong tat duoc PAM Studio. Tat bang Task Manager roi chay lai file nay.
  pause
  exit /b 1
)
for /f %%t in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd-HHmm"') do set "T=%%t"
move /y "%D%\pam-studio.jar" "%D%\pam-studio.jar.bak-%T%" >nul
move /y "%D%\pam-studio.jar.new" "%D%\pam-studio.jar" >nul
echo Da cap nhat. Ban cu: app\pam-studio.jar.bak-%T%
start "" "%~dp0tools\java\bin\javaw.exe" -Dstudio.home="%~dp0." -jar "%D%\pam-studio.jar" --desktop
