@echo off
rem PAM Studio Seedance 3D (nhanh seedance-khong-gian-3d, cong 8098) - chay song song duoc voi PAM Studio cu (cong 8097).
setlocal
set "JAVA=java"
if exist "D:\Dev\Java\bin\javaw.exe" set "JAVA=D:\Dev\Java\bin\javaw.exe"
if "%JAVA%"=="java" if exist "D:\IT\JDK 17\bin\javaw.exe" set "JAVA=D:\IT\JDK 17\bin\javaw.exe"
start "" "%JAVA%" -Dstudio.home="%~dp0." -jar "%~dp0backend\target\pam-studio.jar" --desktop
