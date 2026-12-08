@echo off
chcp 65001 >nul
set "PY=%LOCALAPPDATA%\python-embed\python.exe"
if not exist "%PY%" (
  echo 找不到免安装 Python：%PY%
  echo 不需要管理员权限，也不需要安装 Node.js。
  pause
  exit /b 1
)
cd /d "%~dp0"
"%PY%" "%~dp0serve.py"
if errorlevel 1 pause
