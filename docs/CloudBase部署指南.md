# 智账本 — 腾讯云开发 CloudBase 部署指南（国内稳定 · 最终推荐）

> **为什么选 CloudBase**：你的 Vercel 站点本身正常（API 实测通过），但 `*.vercel.app` 域名在国内被 DNS 污染打不开；Zeabur 又已停运。
> CloudBase 是腾讯云官方平台，服务器在国内、访问快且稳定、默认域名可直接访问、大厂不会跑路。
>
> 本项目已改造为**单服务架构**（Express 同时托管前端页面 + API），用 Dockerfile 部署到 CloudBase 云托管（CloudBase Run），一个服务搞定全部。

---

## 方案原理（答辩可讲）

```
   用户访问 ────▶ ┌──────────────────────────────────┐
                 │  CloudBase 云托管（国内节点，单容器）  │
                 │  / 或 /dashboard → 前端 Vue 页面      │
                 │  /api/*         → Express API         │
                 └───────────────┬──────────────────┘
                                 │ DATABASE_URL
                                 ▼
                        Supabase PostgreSQL
```

Dockerfile 多阶段构建：先构建前端 Vue（`client/dist`），再由 Express 容器同时提供页面和接口。**前后端同源，零跨域**。

---

## 前置条件

- ✅ GitHub 仓库 `lkjgalsdjg/smart-ledger` 已上传**最新版代码**（含根目录 `Dockerfile`）
- ✅ Supabase 项目建好，已执行 `database/init_postgres.sql` 建表
- ✅ 有 Supabase Session pooler 连接串（密码已替换为真实的）

> ⚠️ 这次依赖新增的 `Dockerfile`。请确认 GitHub 仓库根目录有 `Dockerfile`（资料库最新 zip 已含），没有就重新下载覆盖上传。

---

## 第 1 步：开通 CloudBase 环境

1. 打开 https://console.cloud.tencent.com/tcb → 用**微信或 QQ 扫码登录**（无需信用卡）
2. 首次使用会要求**实名认证**（国内平台规定，用身份证即可，几分钟完成）
3. 点 **新建环境**：
   - 环境名称：如 `smart-ledger`
   - 计费方式：选**按量计费**（有免费额度，小项目基本不花钱）
   - 环境类型：选**普通环境**
4. 创建完成后，记下你的**环境 ID**（形如 `smart-ledger-1a2b3c4d5e6f`），后面要用

> 💡 免费额度：CloudBase 每月有一定免费资源量，像这种个人作业小项目基本在免费范围内。若提示需要套餐，选最便宜的或免费试用。

---

## 第 2 步：安装 CLI 并登录

在你电脑的 CMD（或 PowerShell）执行：

```bash
# 安装 CloudBase CLI（需要 Node.js，你之前应该装过）
npm install -g @cloudbase/cli

# 登录（会弹出浏览器让你微信/QQ扫码）
tcb login
```

登录成功后继续。

---

## 第 3 步：部署云托管服务

进入项目目录（换成你的实际路径）：

```bash
cd C:\Users\J3-211\Desktop\11\smart-ledger

# 部署到云托管，服务名设为 smart-ledger-api
tcb cloudrun deploy -e 你的环境ID -s smart-ledger-api --source .
```

> 说明：
> - `-e` 后面填第 1 步记下的环境 ID
> - `-s` 是服务名，可自定义
> - `--source .` 表示用当前目录的 Dockerfile 构建
> - 构建过程会自动执行 Dockerfile：构建前端 → 安装后端依赖 → 启动

等待构建完成（首次约 2-5 分钟）。

---

## 第 4 步：配置环境变量

在腾讯云控制台配置（CLI 部署时也可能提示）：

1. 打开 https://console.cloud.tencent.com/tcb → 进入你的环境
2. 左侧点 **云托管** → 找到 `smart-ledger-api` 服务 → 点进去
3. 找到 **环境变量 / 服务配置** → 添加 2 条：

| 变量名 | 值 |
|--------|-----|
| `DATABASE_URL` | 你的 Supabase Session pooler 连接串（真实密码） |
| `JWT_SECRET` | `smartledger2026supersecretkey`（或任意长字符串） |

4. 保存后服务会自动重启（或手动重启一次）

> 💡 同一页面可把 **最小实例数 MinNum 设为 1**，避免闲置后冷启动等待（免费额度内建议设 1，答辩演示更流畅）。

---

## 第 5 步：拿到访问地址并验证

部署成功后，访问地址格式：

```
https://你的环境ID-smart-ledger-api.ap-shanghai.run.tcloudbase.com
```

（具体地址在控制台云托管服务详情页可以看到）

验证：
1. 打开根地址 → 应显示登录页
2. 打开 `地址/api/health` → 应返回 `{"status":"ok",...}`

---

## 第 6 步：验收

1. 注册新账号 → 自动生成 12 个分类
2. 记一笔账 → 刷新后可见
3. 仪表盘图表、统计正常

全部通过后，把 **tcloudbase.com 地址**交给老师——国内网络可稳定打开。

---

## 常见问题

| 现象 | 原因 / 解决 |
|------|------------|
| `tcb: 不是内部命令` | Node.js 没装或 npm 全局路径没进 PATH；重装 Node.js 后重开 CMD |
| 登录失败 | 确认微信/QQ 扫码成功；网络问题重试 `tcb login` |
| 构建失败 | 看 CLI 输出的报错；常见是 Dockerfile 路径问题，确认在仓库根目录执行且 `Dockerfile` 已上传 |
| `/api` 报 500 | `DATABASE_URL` 密码没替换，或 Supabase 建表没成功（4 张表齐全） |
| 首次访问慢 | 设 MinNum=1 避免冷启动；答辩前先访问一次预热 |
| 首次部署要实名认证 | 国内平台强制要求，用身份证完成即可，通常几分钟 |

---

## 备选方案（若 CloudBase 遇到障碍）

| 平台 | 特点 |
|------|------|
| **帽子云**（maoziyun.com） | 国内可用的 Vercel 替代，支持 Web 应用 + PostgreSQL，免卡，新用户送 ¥20 体验金，2026年11月上线偏新 |
| **EdgeOne Pages**（腾讯云） | 公测免费，国内快，偏静态/边缘函数，全栈需适配 |

---

## 关于课程要求（MySQL vs PostgreSQL）

- 课程写的是 MySQL，Supabase 是 PostgreSQL，两者都是主流关系型数据库。
- 答辩表述建议：*因原计划免费 MySQL 平台（Aiven）2026 年停止服务，改用免费且长期可用的 PostgreSQL（Supabase）；数据建模、SQL 查询、事务与前后端交互均按关系型数据库规范实现*。
- 若老师严格要求 MySQL，项目保留 MySQL 版代码（`database/init.sql`），可切换但需重新部署，请提前确认。
