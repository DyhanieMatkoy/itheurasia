@echo off
setlocal
set "PYTHONUTF8=1"
cd /d "%~dp0.."
if defined ITHEURASIA_PYTHON (
  set "RUNNER_PY=%ITHEURASIA_PYTHON%"
) else (
  set "RUNNER_PY=%APPDATA%\uv\python\cpython-3.13.14-windows-x86_64-none\python.exe"
  if not exist "%APPDATA%\uv\python\cpython-3.13.14-windows-x86_64-none\python.exe" set "RUNNER_PY=python"
)
"%RUNNER_PY%" "%~dp0runner.py" %*
exit /b %errorlevel%
