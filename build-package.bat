@echo off
rem Dong goi ban gui dong nghiep: dist\Script-Studio-2\ + dist\Script-Studio-2.zip (chay build.bat truoc).
setlocal
if exist "D:\Dev\Java\bin\jlink.exe" set "JAVA_HOME=D:\Dev\Java"
"%~dp0tools\node\node.exe" "%~dp0packaging\make-package.mjs" || (echo DONG GOI LOI & exit /b 1)
