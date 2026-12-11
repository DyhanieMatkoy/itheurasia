@echo off
setlocal
"%~dp0src\local-runtime\node_modules\node\bin\node.exe" "%~dp0src\tui-cmd\main.mjs" %*
exit /b %errorlevel%
