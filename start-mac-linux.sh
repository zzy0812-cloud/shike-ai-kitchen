#!/bin/sh
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "未检测到 Node.js。请先安装 Node.js 24 LTS：https://nodejs.org/"
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 24 ]; then
  echo "当前 Node.js 版本过低，请安装 Node.js 24 LTS。"
  node --version
  exit 1
fi

if [ ! -f ".env.local" ]; then
  cp ".env.teacher" ".env.local"
fi

URL="http://localhost:3000/setup.html"
(
  sleep 2
  if command -v open >/dev/null 2>&1; then
    open "$URL"
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL"
  else
    echo "请打开：$URL"
  fi
) &

echo "食刻正在启动。关闭此终端或按 Ctrl+C 可停止服务。"
node server.mjs
