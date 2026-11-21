@echo off
rem Mo Script Studio 2 trong cua so rieng (Edge/Chrome che do app). Dong cua so la tat app (tru khi con tac vu dang chay).
setlocal
set "JAVA=java"
if exist "D:\Dev\Java\bin\javaw.exe" set "JAVA=D:\Dev\Java\bin\javaw.exe"
start "" "%JAVA%" -Dstudio.home="%~dp0." -jar "%~dp0backend\target\script-studio.jar" --desktop
