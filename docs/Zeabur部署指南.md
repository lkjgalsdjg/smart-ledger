# 智账本 — Zeabur 部署指南（国内稳定访问 · 强烈推荐）

> 你的网络访问不了 Vercel（`ERR_CONNECTION_TIMED_OUT`），答辩现场大概率也一样。
> **Zeabur 是国人团队做的平台，免费域名在国内可正常访问、中文界面、GitHub 登录、无需信用卡**，是目前最稳妥的选择。
>
> 本方案把前端 + 后端合并为**一个 Express 服务**（后端同时托管前端页面），部署配置最简单。

---

## 方案原理（答辩可讲）

```
   用户访问 ────▶ ┌────────────────────────────┐
                 │  Zeabur（单个 Express 服务，国内节点）│
                 │  / 或 /dashboard → 前端页面   │
                 │  /api/*         → 后端接口    │
                 └─────────────┬──────────────┘
                               │ DATABASE_URL
                               ▼
                      Supabase PostgreSQL
```

一个服务、一个域名、一个端口，前后端同源，零跨域。

---

## 前置条件（你应该已完成）

- ✅ GitHub 仓库 `lkjgalsdjg/smart-ledger` 已上传**最新版代码**
- ✅ Supabase 项目建好，已执行 `database/init_postgres.sql` 建表
- ✅ 有 Supabase Session pooler 连接串（密码已替换成真实的）

> ⚠️ 关键：这次部署依赖**最新版代码**（Express 已改造为能托管前端页面）。请确认 GitHub 仓库里：
> - `server/src/app.js` 是改造版（含 `CLIENT_DIST`、`express.static`）
> - 根目录有 `package.json`（含 `build` 和 `start` 脚本）
> - `client/` 前端源码齐全
>
> 若不确定，把资料库里的最新 zip 重新下载解压后覆盖上传 GitHub。

---

## 第 1 步：注册 Zeabur

1. 打开 https://zeabur.com → 点右上角 **登录**
2. 选 **使用 GitHub 登录** → GitHub 授权页点 **Authorize**
3. 免费计划**无需信用卡**（官方 Free Plan 明确说明）

> 若创建项目时要求验证账号，按提示用**手机号**验证即可（国内手机号可用，无需信用卡）。

---

## 第 2 步：创建项目并选择区域

1. 进入控制台 → 点 **创建项目**（Create Project）
2. 区域选择：
   - **Hong Kong（香港）** 或 **Asia（亚洲）** ← 国内访问最快
3. 创建后会看到一个空项目面板

> 如果选择部署类型时看到「共享集群」「专用服务器」等选项：免费计划选**共享集群 / 免费试用**（Shared / Free）；若提示共享集群不再支持新建，选最便宜的按量付费方案（小项目每月几毛钱，需绑定支付方式），或优先尝试香港共享集群。

---

## 第 3 步：添加服务（从 GitHub 部署）

1. 在项目里点 **添加服务**（Add Service）→ 选 **Git / GitHub**
2. 首次使用会要求授权 GitHub → 授权后选中仓库 `lkjgalsdjg/smart-ledger`
3. Zeabur 会自动检测到 Node.js 项目，按根目录 `package.json` 配置：
   - **Build Command（构建命令）**：`npm run build`
     （根目录已配好：进入 client 安装依赖并构建前端，生成 `client/dist`）
   - **Start Command（启动命令）**：`npm start`
     （运行 `node server/src/app.js`，单服务同时提供前端和 API）
4. 如果界面有 **Root Directory（根目录）** 选项，保持**仓库根目录**（不要填 client）

---

## 第 4 步：配置环境变量

在服务详情 → **环境变量**（Environment Variables）添加：

| 变量名 | 值 | 说明 |
|--------|-----|------|
| `DATABASE_URL` | 你的 Supabase Session pooler 连接串（真实密码） | 数据库连接 |
| `JWT_SECRET` | `smartledger2026supersecretkey`（或任意长字符串） | JWT 签名 |

> ✅ 不需要 `CLIENT_URL`、`PORT`、`VITE_API_BASE_URL`——单服务同源部署用不到。
> `PORT` 由 Zeabur 自动注入，代码读 `process.env.PORT`，兼容。

---

## 第 5 步：等待部署 + 生成域名

1. 点 **部署**（Deploy），等待状态从 Building → Deploying → **Running**（约 1-3 分钟）
2. 服务详情 → **网络**（Networking）→ 点 **生成域名**（Generate Domain）
3. 得到免费域名，类似：`smart-ledger-xxxxx.zeabur.app`
4. 浏览器打开验证：
   - 根地址 → 登录页
   - `/api/health` → `{"status":"ok",...}`

---

## 第 6 步：验收

1. 注册新账号 → 自动生成 12 个分类
2. 记一笔账 → 刷新后账单列表可见
3. 仪表盘图表、统计正常

全部通过，把 **zeabur.app 网址**交给老师即可——这个域名在国内可以正常打开。

---

## 常见问题

| 现象 | 原因 / 解决 |
|------|------------|
| 构建失败 `npm install` 报错 | 确认 Build Command 是 `npm run build`，Start Command 是 `npm start` |
| 打开是 404 或空白 | 确认构建产物 `client/dist/index.html` 生成了；看构建日志是否有 error |
| `/api` 报 500 | `DATABASE_URL` 密码没替换；或 Supabase 建表没成功（4 张表齐全） |
| 免费服务休眠后首次访问慢 | 免费计划闲置会自动休眠，首次访问需唤醒几秒，属正常；答辩前先访问一次预热 |
| 想换成国内服务器节点 | Zeabur 支持自带服务器（BYO），可绑定腾讯云/阿里云轻量服务器，但需备案域名；免费共享集群+香港节点最简单 |

---

## 关于 Vercel 部署为何放弃

Vercel 功能强大、部署成功且 API 正常，但其节点在境外，**国内直连经常 `ERR_CONNECTION_TIMED_OUT`**（你已实测遇到）。
答辩时老师网络同样可能打不开，因此改用国内可访问的 Zeabur。代码已改造为单服务形态，两个平台都能跑，但**推荐用 Zeabur**。

---

## 关于课程要求（MySQL vs PostgreSQL）

- 课程写的是 MySQL，Supabase 是 PostgreSQL，两者都是主流关系型数据库。
- 答辩表述建议：*因原计划免费 MySQL 平台（Aiven）2026 年停止服务，改用免费且长期可用的 PostgreSQL（Supabase）；数据建模、SQL 查询、事务与前后端交互均按关系型数据库规范实现*。
- 若老师严格要求 MySQL，项目保留 MySQL 版代码（`database/init.sql`），可切换但需重新部署，请提前确认。
