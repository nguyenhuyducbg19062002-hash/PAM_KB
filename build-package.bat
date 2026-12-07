@echo off
rem Dong goi PAM Studio ban gui dong nghiep: dist\PAM-Studio\ + dist\PAM-Studio.zip (chay build.bat truoc).
setlocal
if exist "D:\Dev\Java\bin\jlink.exe" set "JAVA_HOME=D:\Dev\Java"
if not defined JAVA_HOME if exist "D:\IT\JDK 17\bin\jlink.exe" set "JAVA_HOME=D:\IT\JDK 17"
"%~dp0tools\node\node.exe" "%~dp0packaging\make-package.mjs" || (echo DONG GOI LOI & exit /b 1)
