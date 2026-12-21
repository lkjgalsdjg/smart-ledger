# 智账本 — Vercel 全栈一键部署指南（推荐方案）

> 本方案把**前端 Vue3 + 后端 Express** 部署在**同一个 Vercel 项目、同一个域名**下。
> 优点：**无需信用卡、无需 Koyeb、无需 Render 绑卡、天然无跨域问题**。
> 数据库仍用你已建好的 Supabase（PostgreSQL）。

---

## 方案原理（答辩可讲）

```
                    ┌────────────────────────────┐
   用户访问 ────────▶│   Vercel（同一个域名）       │
                    │                            │
                    │  /          → 前端页面       │
                    │  /dashboard  → 前端页面       │
                    │  /api/*      → Serverless函数 │  ← Express 后端
                    └─────────────┬──────────────┘
                                  │ DATABASE_URL
                                  ▼
                         Supabase PostgreSQL
```

前端请求的 `/api/xxx` 与页面**同源**，由 Vercel  internally 转发给后端 Serverless Function，
所以**不需要配 CORS、不需要 CLIENT_URL、不需要 VITE_API_BASE_URL**——比前后端分离方案简单得多。

---

## 前置条件（你应该已完成）

- ✅ GitHub 仓库 `lkjgalsdjg/smart-ledger` 已上传**最新代码**（含根目录 `api/`、`package.json`、`vercel.json`）
- ✅ Supabase 项目已建好，已执行 `database/init_postgres.sql` 建表
- ✅ 已拿到 Session pooler 连接串：
  `postgresql://postgres.项目ID:密码@aws-0-xxx.pooler.supabase.com:5432/postgres`

> ⚠️ 重要：这次部署用的是**仓库根目录**作为项目根，代码里新增了 `api/`、`vercel.json`、`package.json`、`server/src/app.js`（改造版）。
> 如果你之前上传的 GitHub 仓库还是旧版（没有 `api/` 文件夹），需要重新上传最新版 zip 里的内容，把 `api/` 文件夹一起传上去。

---

## 第 1 步：导入 GitHub 仓库到 Vercel

1. 打开 https://vercel.com → 用 **GitHub 账号**登录（免信用卡）
2. 点 **Add New** → **Project** → 选择仓库 `lkjgalsdjg/smart-ledger` → **Import**
3. 关键配置（⚠️ 别选错）：

| 配置项 | 填什么 | 说明 |
|--------|--------|------|
| **Root Directory** | **留空 / 点击 Edit 选仓库根目录**（不要选 client） | 全栈项目根就在仓库根 |
| Framework Preset | **Other**（或自动识别为 Vite 后手动改） | Vercel 会自动读 vercel.json |
| Build Command | 保持默认（vercel.json 里已配置） | 会自动构建 client |
| Output Directory | 保持默认（vercel.json 里已配置） | 指向 client/dist |

---

## 第 2 步：配置环境变量（只需 2 条）

展开 **Environment Variables**，添加：

| 变量名 | 值 | 说明 |
|--------|-----|------|
| `DATABASE_URL` | 你的 Supabase Session pooler 连接串（密码已替换） | 数据库连接 |
| `JWT_SECRET` | 任意随机长字符串，如 `smartledger2026supersecretkey` | JWT 签名密钥 |

> ✅ **不需要** `CLIENT_URL`、`VITE_API_BASE_URL`、`PORT`——同源部署用不到。

---

## 第 3 步：部署

1. 点 **Deploy**，等待构建（1-2 分钟）
2. 成功后得到公网地址，如 `https://smart-ledger-xxx.vercel.app`
3. 验证后端：浏览器打开 `https://你的地址/api/health`，应返回 `{"status":"ok",...}`
4. 验证前端：打开 `https://你的地址`，应看到登录页

---

## 第 4 步：验收

1. 注册新账号 → 自动创建 12 个分类
2. 记一笔账 → 刷新后账单列表可见
3. 仪表盘图表、统计数字正常显示

全部通过即把**这个 Vercel 地址**交给老师，就是要求的"公网可访问地址"。

---

## 常见问题

| 现象 | 原因 / 解决 |
|------|------------|
| `/api/health` 返回 404 或 500 | ① 确认 `api/` 文件夹已上传到 GitHub；② Build & Runtime Logs 里看红色报错，常见是 `DATABASE_URL` 密码没替换 |
| 页面能开但登录/记账报错 | 看 DevTools → Network → 对应 /api 请求的响应；数据库连接问题最多 |
| 构建失败 `npm install` 报错 | Vercel Node 版本设 20.x：Project Settings → General → Node.js Version → 20 |
| 修改了代码但线上没变 | Vercel 每次 push 自动重新部署；手动触发：Deployments → 最新一条 → Redeploy |
| 首次访问慢（几秒） | Serverless 冷启动属正常，答辩前先访问一次预热 |

---

## 关于课程要求（MySQL vs PostgreSQL）

- 课程写的是 **MySQL**，Supabase 是 **PostgreSQL**，两者都是主流关系型数据库。
- 答辩表述建议：*因原计划的免费 MySQL 平台（Aiven）已于 2026 年停止服务，改用免费且长期可用的 PostgreSQL (Supabase)；数据建模、SQL 查询、事务处理、前后端交互均按关系型数据库规范实现，能力要求一致*。
- 若老师严格要求 MySQL，项目保留了 MySQL 版代码（`database/init.sql`），可切换，但需重新部署，请提前确认。
