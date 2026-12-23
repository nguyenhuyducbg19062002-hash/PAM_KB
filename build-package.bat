@echo off
rem Dong goi PAM Studio: ra dung 1 file dist\PAM-Studio-Setup.exe (khong co Inno Setup: dist\PAM-Studio.zip). Chay build.bat truoc.
setlocal
if exist "D:\Dev\Java\bin\jlink.exe" set "JAVA_HOME=D:\Dev\Java"
if not defined JAVA_HOME if exist "D:\IT\JDK 17\bin\jlink.exe" set "JAVA_HOME=D:\IT\JDK 17"
"%~dp0tools\node\node.exe" "%~dp0packaging\make-package.mjs" || (echo DONG GOI LOI & exit /b 1)
