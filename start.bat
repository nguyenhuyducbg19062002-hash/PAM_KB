@echo off
rem Mo PAM Studio trong cua so rieng (Edge/Chrome che do app). Dong cua so la tat app (tru khi con tac vu dang chay).
setlocal
set "JAVA=java"
if exist "D:\Dev\Java\bin\javaw.exe" set "JAVA=D:\Dev\Java\bin\javaw.exe"
if "%JAVA%"=="java" if exist "D:\IT\JDK 17\bin\javaw.exe" set "JAVA=D:\IT\JDK 17\bin\javaw.exe"
start "" "%JAVA%" -Dstudio.home="%~dp0." -jar "%~dp0backend\target\pam-studio.jar" --desktop
