@echo off
rem Mo Script Studio 2 (ban gui dong nghiep: Java, Node, Python da kem san trong thu muc tools).
setlocal
set "HOME_DIR=%~dp0."
set "JAVA=%~dp0tools\java\bin\javaw.exe"
if not exist "%JAVA%" (
  echo Thieu tools\java - hay giai nen lai ca thu muc Script-Studio-2.
  pause
  exit /b 1
)
where claude >nul 2>nul || if not exist "%USERPROFILE%\.local\bin\claude.exe" (
  echo Chua co Claude Code tren may nay. Chay Dang-nhap-Claude.bat truoc ^(lam 1 lan^).
  pause
  exit /b 1
)
start "" "%JAVA%" -Dstudio.home="%HOME_DIR%" -jar "%~dp0app\script-studio.jar" --desktop
