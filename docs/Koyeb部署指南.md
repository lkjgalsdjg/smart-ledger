# 智账本 — Koyeb 部署指南（免信用卡方案）

> 本方案替代 Render（Render 免费版部署 Web 服务需绑卡做 $1 预授权）。
> Koyeb 免费版**无需信用卡**、从 GitHub 自动部署、可连接你已建好的 Supabase 数据库。
> 部署完成后你会得到后端公网地址，前端仍用 Vercel 部署（也无需信用卡）。

## 前置条件（你应该已经完成）

- ✅ GitHub 仓库 `lkjgalsdjg/smart-ledger` 已上传 PostgreSQL 新版代码
- ✅ Supabase 项目已建好，已执行 `init_postgres.sql` 建表
- ✅ 已拿到 Session pooler 连接串（`postgresql://postgres.项目ID:密码@aws-0-xxx.pooler.supabase.com:5432/postgres`）

---

## 第 1 步：注册 Koyeb

1. 打开 https://www.koyeb.com → 点 **Get Started** / **Sign up**
2. 选 **Continue with GitHub**（用你的 GitHub 账号登录，同时授权它读取仓库）
3. 完成邮箱验证即可，**全程不需要信用卡**

---

## 第 2 步：创建后端服务

1. 进入控制台后，点 **Create App**（或 **Deploy** → **Web Service**）
2. 部署来源选 **GitHub** → 选中仓库 `lkjgalsdjg/smart-ledger`
3. 关键配置如下（逐项填写）：

| 配置项 | 填什么 | 说明 |
|--------|--------|------|
| App name | `smart-ledger-api`（任意） | 生成的公网域名前缀 |
| Branch | `main` | 默认分支 |
| **Root Directory** | `server` | ⚠️ 重要！后端代码在 server 子目录 |
| Builder | **Node.js**（自动检测） | 不要选 Dockerfile |
| Build command | `npm install` | 安装依赖 |
| Run command | `npm start` | 启动后端（已配置好） |
| Instance type | **Free**（512MB / 0.1vCPU） | 免费档，选 Eco/Free |

> 如果界面让你选区域（Region），默认即可（如 `Washington, D.C.` / `Frankfurt`）。

---

## 第 3 步：配置环境变量

在配置页找到 **Environment variables** 区域，逐条添加：

| 变量名 | 值 | 说明 |
|--------|-----|------|
| `DATABASE_URL` | 你的 Supabase Session pooler 连接串（把密码替换好） | 数据库连接 |
| `JWT_SECRET` | 任意随机长字符串，如 `smartledger2026supersecretkey` | JWT 签名密钥 |
| `JWT_EXPIRES` | `30d` | token 有效期 |
| `CLIENT_URL` | 先填 `http://localhost:5173`，前端部署完再改 | 跨域白名单 |

> `PORT` 不用填——Koyeb 会自动注入，后端代码读的是 `process.env.PORT`，兼容。

---

## 第 4 步：部署并验证

1. 点 **Deploy**，等待构建（约 1-2 分钟）
2. 状态变成 **Healthy / Running** 后，复制给你的公网地址，类似：
   `https://smart-ledger-api-xxxxx.koyeb.app`
3. 浏览器打开 `https://你的地址/api/health`，看到 JSON 返回（如 `{"status":"ok"}`）说明后端活着

---

## 第 5 步：部署前端（Vercel，免信用卡）

1. 打开 https://vercel.com → **Add New** → **Project** → 导入同一个 GitHub 仓库
2. **Root Directory** 选 `client`（⚠️ 重要）
3. Environment Variables 添加一条：
   - `VITE_API_BASE_URL` = `https://你的Koyeb后端地址/api`
   （如 `https://smart-ledger-api-xxxxx.koyeb.app/api`，注意结尾带 `/api`，不要多余斜杠）
4. 点 **Deploy**，完成后得到前端地址，如 `https://smart-ledger-xxx.vercel.app`

---

## 第 6 步：回填跨域地址

回到 Koyeb → 你的 App → **Settings** → **Environment variables**：

- 把 `CLIENT_URL` 改成第 5 步拿到的 Vercel 前端地址（不要带 `/` 结尾）
- 保存后服务会自动重启

---

## 最终验收

打开 Vercel 前端地址：

1. 注册一个新账号 → 应自动创建 12 个分类
2. 记一笔账 → 刷新后账单列表能看到
3. 打开仪表盘 → 图表、统计数字正常显示

全部通过即可把这个**前端网址**交给老师。

---

## 常见问题

| 现象 | 原因 / 解决 |
|------|------------|
| 后端 `/api/health` 打不开或 502 | 看 Koyeb 的 **Logs** 页红色报错；常见是 `DATABASE_URL` 密码没替换或填错 |
| 注册报 500 | 检查 Supabase 建表是否成功（4 张表齐全）；确认用的是 Session pooler 连接串 |
| 前端能打开但登录/记账报错 | `VITE_API_BASE_URL` 填错，必须是 Koyeb 地址 + `/api`；改完要**重新部署**前端才生效 |
| 前端跨域报 CORS 错误 | `CLIENT_URL` 没回填成 Vercel 地址，或改完 Koyeb 没重启完 |
| Koyeb 首次访问很慢（几十秒） | 免费实例闲置后会休眠，首次访问需唤醒，属正常现象；答辩前先访问一次预热 |

---

## 关于课程要求

- 课程要求写的是 **MySQL**，而 Supabase 是 **PostgreSQL**。两者都是主流关系型数据库，功能一致。
- 答辩时可强调：*因免费 MySQL 平台（Aiven）已停止服务，改用同为主流关系型数据库的 PostgreSQL (Supabase)，数据建模、SQL 查询、前后端交互均按关系型数据库规范实现*。
- 若老师严格要求 MySQL，可切换回项目中的 MySQL 版代码（本地 `database/init.sql` 保留），但这需要重新部署，请提前确认。
