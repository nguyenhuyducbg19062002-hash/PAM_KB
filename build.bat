@echo off
rem Build Script Studio 2: giao dien (Vue) -> backend\src\main\resources\static, roi dong goi jar (chay ca test).
rem Tat app (cong 8096) truoc khi build.
setlocal
cd /d "%~dp0frontend"
rem npm lay tu PATH (may nay: thu muc "Moi Truong" trong D:\Dev da co san trong PATH)
call npm run build || goto :err
cd /d "%~dp0backend"
if exist "D:\Dev\Java\bin\java.exe" set "JAVA_HOME=D:\Dev\Java"
call "%~dp0backend\mvnw.cmd" -q package || goto :err
echo.
echo Xong: backend\target\script-studio.jar
exit /b 0
:err
echo BUILD LOI
exit /b 1
