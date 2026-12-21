# 🌐 Supabase + Render + Vercel 部署指南（PostgreSQL 版）

> 本版本的后端已改为 **PostgreSQL**，配合你已经注册的 Supabase 使用。
> 全程免费，约 20 分钟完成。
>
> ⚠️ 注意：你的课程要求写的是 MySQL，本方案用的是 PostgreSQL（Supabase 的底层数据库），功能完全一致但数据库类型不同。答辩时如需严格符合"MySQL"字样，可考虑改用 MySQL 方案（见文末备选）。

## 总览

```
GitHub 仓库  →  Supabase (PostgreSQL)  →  Render 部署后端  →  Vercel 部署前端
   (存代码)         (存数据)                (跑API)             (展示页面)
```

---

## 第 1 步：代码上传到 GitHub ✅（你已完成）

仓库：`https://github.com/lkjgalsdjg/smart-ledger`

> ⚠️ 重要：你 GitHub 上目前是**旧版 MySQL 代码**。请先重新上传新版（PostgreSQL 版）：
> - **最简单**：在 GitHub 仓库页面，把改好的几个文件逐个覆盖上传：
>   - `server/package.json`、`server/src/db.js`、`server/src/routes/` 下全部 5 个 js、`server/.env.example`
>   - `database/init_postgres.sql`（新增文件）
>   - `render.yaml`
> - **或者**：重新从资料库下载最新 zip，解压后按之前的方式重新上传整个仓库。
>
> 必须确保线上是新版，否则 Render 会用 mysql2 驱动连 PostgreSQL 而失败。

---

## 第 2 步：Supabase 配置数据库（约 8 分钟）

### 2.1 创建项目和表

1. 打开 https://supabase.com/dashboard，登录
2. 点 **New project**，填写：
   - Name：`smart-ledger`
   - Database Password：**设一个强密码并记下来**（页面之后不再显示，忘了可重置）
   - Region：选离你近的（如 Southeast Asia）
3. 等待约 2 分钟项目创建完成
4. 左侧菜单点 **SQL Editor** → **New query**
5. 打开你项目里的 `database/init_postgres.sql`，把**全部内容复制粘贴**进去
6. 点右下角 **Run**，看到 "Success. No rows returned" 即建表成功
7. 左侧点 **Table Editor**，确认出现 `users`、`categories`、`transactions`、`budgets` 四张表

### 2.2 获取连接字符串（关键）

1. 顶部点 **Connect** 按钮
2. 在连接方法里选 **Session pooler**（长驻后端推荐，IPv4 兼容）
3. 会看到类似这样的连接串，**复制并记下来**：

```
postgresql://postgres.[项目ID]:[你的数据库密码]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
```

> - `[项目ID]` 和 `[POOLER-HOST]` 以面板实际显示为准，不要手敲
> - `[你的数据库密码]` 换成第 2.1 步设的密码
> - 若密码里有 `@ # & ?` 等特殊字符，需 URL 编码（如 `@`→`%40`）
> - 如果面板里 Session pooler 下显示的端口是 5432，直接用即可

---

## 第 3 步：Render 部署后端（约 3 分钟）

1. 打开 https://render.com，用 GitHub 登录
2. **New +** → **Blueprint** → 选择 `smart-ledger` 仓库 → Apply
   - 仓库里的 `render.yaml` 会自动创建 `smart-ledger-api` 服务
3. 进入服务的 **Environment** 标签，补齐：

| 变量名 | 填什么 |
|--------|--------|
| DATABASE_URL | 第 2.2 步复制的完整连接字符串 |
| CLIENT_URL | 先留空，第 4 步后回来填 |

> JWT_SECRET 蓝图已自动生成，不用填。

4. 保存等待部署完成（约 2 分钟）
5. 打开 `https://smart-ledger-api.onrender.com/api/health`（换成你的实际地址），看到 `{"status":"ok"}` 成功

> 💡 如果日志显示数据库连接失败，重点检查：连接串里的密码是否正确、是否用了 Session pooler 的连接串（端口 5432、用户名带项目 ID）。

---

## 第 4 步：Vercel 部署前端（约 2 分钟）

1. 打开 https://vercel.com，用 GitHub 登录
2. **Add New** → **Project** → 选择 `smart-ledger` → Import
3. 配置：
   - **Root Directory**：Edit 选 `client`
   - Framework：自动识别 Vite
4. Environment Variables 添加：
   ```
   VITE_API_BASE_URL = https://smart-ledger-api.onrender.com/api
   ```
   > 填第 3 步你的实际后端地址 + `/api`
5. Deploy，记下前端地址 `https://smart-ledger.vercel.app`

---

## 第 5 步：回填 CORS + 验收（约 1 分钟）

1. 回到 Render → `smart-ledger-api` → Environment → 填：
   ```
   CLIENT_URL=https://smart-ledger.vercel.app
   ```
   保存自动重启

2. 打开前端地址验收：

- [ ] 注册账号 → 自动创建 12 个分类
- [ ] 记一笔支出 → 仪表盘出现数据
- [ ] 图表正常渲染
- [ ] 分析报告有内容

通过后把**前端地址**提交给老师。

---

## 🆘 常见报错速查

| 报错 | 原因 | 解决 |
|------|------|------|
| 注册报 500，日志有 `password authentication failed` | 连接串密码错 | 检查 DATABASE_URL 里的密码，特殊字符需 URL 编码 |
| 注册报 500，日志有 `Tenant or user not found` | 用户名/主机不匹配 | 必须整条复制 Session pooler 的连接串，不要手动拼 |
| 注册报 500，日志有 `relation "users" does not exist` | 表没建 | 回到第 2.1 步在 SQL Editor 执行 init_postgres.sql |
| 前端请求 404 / 空白 | baseURL 没配 | 确认 Vercel 的 VITE_API_BASE_URL 是后端地址+/api |
| CORS 错误 | CLIENT_URL 不匹配 | 与前端地址完全一致，含 https |
| 首次访问很慢 | Render 免费实例休眠 | 答辩前先访问 `/api/health` 唤醒 |
| Supabase 免费项目暂停 | 免费项目一周无访问会暂停 | 登录 Supabase 面板点恢复，或答辩前先访问一次 |
| `Cannot use prepared statements` | 用了事务池模式 | 本方案用 Session pooler，不会出现；若改用 Transaction pooler 需关掉 prepared statements |

---

## 💡 备选：严格符合"MySQL"要求

如果老师严格检查数据库类型必须是 MySQL，可改用：
- **FreeSQLDatabase**（免费 MySQL）：https://www.freesqldatabase.com，用它的话需要把后端换回 MySQL 版本（资料库里有历史版本，或找我帮你切换）
- **Oracle Cloud Always Free MySQL**：永久免费但注册需信用卡验证
- 告诉我你的选择，我可以帮你把代码切换成对应版本
