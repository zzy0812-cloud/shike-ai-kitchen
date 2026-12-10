@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo 未检测到 Node.js。
  echo 请先安装 Node.js 24 LTS：https://nodejs.org/
  echo 安装完成后重新双击本文件。
  echo.
  pause
  exit /b 1
)

for /f %%v in ('node -p "process.versions.node.split('.')[0]"') do set NODE_MAJOR=%%v
if %NODE_MAJOR% LSS 24 (
  echo.
  echo 当前 Node.js 版本过低，请安装 Node.js 24 LTS。
  echo 当前版本：
  node --version
  echo.
  pause
  exit /b 1
)

if not exist ".env.local" (
  copy /y ".env.teacher" ".env.local" >nul
)

echo.
echo 食刻正在启动，浏览器会自动打开。
echo 使用期间请不要关闭当前窗口。
echo.

start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:3000/setup.html'"
node server.mjs

echo.
echo 服务已停止。按任意键关闭窗口。
pause >nul
