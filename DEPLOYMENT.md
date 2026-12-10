# 公网部署说明

项目包含完整的 Docker 配置和 Render Blueprint。默认配置使用 Render 免费 Web Service。

## 方案一：Render 持久部署

### 1. 上传代码

把项目推送到一个 GitHub 仓库。不要提交 `.env.local`、`.env.public`、`data/app.db` 或 `data/uploads` 中的图片。

### 2. 创建 Render Blueprint

1. 登录 Render。
2. 选择 New -> Blueprint。
3. 连接 GitHub 仓库。
4. Render 会读取根目录的 `render.yaml`。
5. 按提示创建 Web Service。

`render.yaml` 默认使用 `free` 套餐，不配置持久磁盘。服务休眠、重启或重新部署后，SQLite 历史数据可能丢失。

### 3. 填写 Secret

在 Render 的 Environment 页面填写：

```env
AI_API_KEY=DashScope API Key
```

不要把这些值提交到 GitHub。

### 4. 验证

部署完成后依次检查：

```text
https://你的域名/healthz
https://你的域名/login.html
```

`/healthz` 应返回：

```json
{"ok":true}
```

打开主域名后应直接进入登录页。

## 方案二：任意 Docker 云服务器

```sh
docker build -t shike-ai-kitchen .
docker run -d \
  --name shike-ai-kitchen \
  --restart unless-stopped \
  -p 3000:3000 \
  -v shike-data:/app/data \
  --env-file .env.public \
  shike-ai-kitchen
```

建议在服务器前配置 Nginx/Caddy HTTPS 反向代理。

## 安全与额度限制

- 公网链接不需要访问口令，任何拿到链接的人都可以进入登录页。
- 服务端限制每个账号每小时最多识别 10 次、生成 8 次菜谱。
- 同一 IP 每小时最多识别 25 次、生成 20 次菜谱。
- API Key 只能配置在服务器环境变量中。
- 不要把 `.env.public` 或 `.env.local` 上传到公开仓库。
- 公网版本默认使用课程演示验证码。若要使用真实邮件，请配置 Supabase 并设置 `AUTH_DEV_MODE=false`。
- 持久磁盘必须挂载到 `/app/data`。

## 升级持久存储

如果需要长期保存历史记录和图片：

1. 将 `render.yaml` 中的 `plan: free` 改为 `plan: starter`。
2. 增加 1 GB 持久磁盘并挂载到 `/app/data`。
3. 在 Render 中确认价格后再应用变更。
