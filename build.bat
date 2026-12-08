@echo off
rem Build PAM Studio: giao dien (Vue) -> backend\src\main\resources\static, roi dong goi jar (chay ca test).
rem Tat app (cong 8097) truoc khi build.
setlocal
cd /d "%~dp0frontend"
call npm run build || goto :err
cd /d "%~dp0backend"
if exist "D:\Dev\Java\bin\java.exe" set "JAVA_HOME=D:\Dev\Java"
if not defined JAVA_HOME if exist "D:\IT\JDK 17\bin\java.exe" set "JAVA_HOME=D:\IT\JDK 17"
call "%~dp0backend\mvnw.cmd" -q package || goto :err
echo.
echo Xong: backend\target\pam-studio.jar
exit /b 0
:err
echo BUILD LOI
exit /b 1
