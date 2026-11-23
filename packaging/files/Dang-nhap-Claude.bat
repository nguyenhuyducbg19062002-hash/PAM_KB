@echo off
rem Lan dau tren may moi: cai Claude Code (neu chua co) roi dang nhap tai khoan Claude (Pro/Max) cua ban.
setlocal
set "CLAUDE=%USERPROFILE%\.local\bin\claude.exe"
if not exist "%CLAUDE%" (
  where claude >nul 2>nul && set "CLAUDE=claude"
)
if not exist "%CLAUDE%" if not "%CLAUDE%"=="claude" (
  echo Dang cai Claude Code ^(can Internet^)...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://claude.ai/install.ps1 | iex"
  set "CLAUDE=%USERPROFILE%\.local\bin\claude.exe"
)
if not exist "%CLAUDE%" if not "%CLAUDE%"=="claude" (
  echo Cai Claude Code khong thanh cong. Xem https://claude.com/claude-code
  pause
  exit /b 1
)
echo.
echo Cua so Claude Code se mo. Dang nhap theo huong dan tren man hinh ^(go /login neu no khong tu hoi^),
echo dang nhap xong thi go /exit roi mo "Script Studio 2.bat".
echo.
"%CLAUDE%"
pause
