# 食刻

一个轻量的 AI 食材识别与菜谱生成课程项目。用户通过邮箱验证码登录，上传冰箱或厨房台面的照片，确认识别出的食材后生成菜谱。

## 当前进度

- [x] 第 1 块：项目骨架、页面视觉、邮箱验证码登录
- [x] 第 2 块：图片上传、视觉模型识别与食材校正
- [x] 第 3 块：真实 LLM 菜谱生成、结构化展示与重新生成
- [x] 第 4 块：历史记录、详情查看、删除、数据隔离与异常处理

## 核心功能

- 邮箱验证码登录，本地开发可启用测试验证码
- 冰箱或厨房照片上传与格式校验
- 真实视觉模型识别食材，支持人工校正
- 真实 LLM 生成两份结构化菜谱
- 历史记录列表、菜谱详情和记录删除
- 私有图片访问控制和用户数据隔离

## 运行

项目使用 Node.js 内置 HTTP 与 SQLite，不需要安装 npm 依赖。

```powershell
Copy-Item .env.example .env.local
node server.mjs
```

浏览器打开 `http://localhost:3000`。

同一 Wi-Fi 下的手机可打开终端启动时输出的“局域网访问”地址。若手机仍无法连接，需要在 Windows 防火墙中允许 Node.js 通过专用网络。

## 邮箱验证码

1. 在 Supabase 创建项目。
2. 将项目的 URL 和 anon key 写入 `.env.local`。
3. 在 Supabase 的 Email 模板中使用 OTP 模板，并确保模板包含 `{{ .Token }}`。
4. 将 `AUTH_DEV_MODE` 设置为 `false`。

本地无网络时，可临时设置 `AUTH_DEV_MODE=true`。页面会显示一个仅用于本地测试的验证码，不会发送邮件。

## AI 配置

食材识别使用 OpenAI Chat Completions 多模态接口。默认接口地址和模型已经配置好，只需要在 `.env.local` 中填写一行：

```env
AI_API_KEY=你的 OpenAI API Key
```

密钥只会在服务端读取，不会发送到浏览器。默认视觉与文本模型均为 `gpt-4o-mini`，接口地址为 `https://api.openai.com/v1`。未填写密钥时，识别页会显示明确错误，不会返回模拟食材。

当前课程环境也可使用 DashScope 的 OpenAI 兼容模式，例如：

```env
AI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
VISION_MODEL=qwen3-vl-plus
TEXT_MODEL=qwen-flash-2025-07-28
```
