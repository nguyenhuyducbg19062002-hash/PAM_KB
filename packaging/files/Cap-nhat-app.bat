@echo off
rem Cap nhat PAM Studio: thay app\pam-studio.jar bang app\pam-studio.jar.new (giu ban cu .bak-<ngay gio>), roi mo lai app.
rem Chi chay khi PAM Studio DA DONG. Chi xet tien trinh java/javaw (lenh kiem nay co duong dan jar trong dong lenh cua chinh no). Kiem theo tien trinh dung dung file jar nay (khong theo cong) nen Script-Studio-2 dang mo khong anh huong.
setlocal
set "D=%~dp0app"
if not exist "%D%\pam-studio.jar.new" (
  echo Khong co ban moi ^(app\pam-studio.jar.new^). Khong can cap nhat.
  pause
  exit /b 0
)
powershell -NoProfile -Command "$j=[IO.Path]::GetFullPath('%D%\pam-studio.jar'); if (Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq 'javaw.exe' -or $_.Name -eq 'java.exe') -and $_.CommandLine -and $_.CommandLine.Contains($j) }) { exit 1 }"
if errorlevel 1 (
  echo PAM Studio van dang mo. Dong cua so PAM Studio ^(cho cac du an dang chay xong hoac bam Dung^) roi chay lai file nay.
  pause
  exit /b 1
)
for /f %%t in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd-HHmm"') do set "T=%%t"
move /y "%D%\pam-studio.jar" "%D%\pam-studio.jar.bak-%T%" >nul
move /y "%D%\pam-studio.jar.new" "%D%\pam-studio.jar" >nul
echo Da cap nhat. Ban cu: app\pam-studio.jar.bak-%T%
start "" "%~dp0tools\java\bin\javaw.exe" -Dstudio.home="%~dp0." -jar "%D%\pam-studio.jar" --desktop
