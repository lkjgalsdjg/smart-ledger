# 💰 记账本 — 智能记账与财务分析系统

一个基于 Vue 3 + Node.js + PostgreSQL 的全栈记账应用，帮助用户追踪收支、管理预算、分析消费习惯。

> 📌 当前版本为 **PostgreSQL 版**（适配 Supabase）。如需 MySQL 版本请注意：课程若严格要求 MySQL，需切换数据库方案。

## ✨ 功能特性

- 🔐 用户注册/登录（JWT 认证）
- ➕ 快速记账（收入/支出、分类、备注、日期）
- 📋 账单明细（筛选、搜索、分页、编辑、删除）
- 🎯 预算管理（总预算 + 分类预算，实时进度追踪）
- 📊 数据可视化（收支趋势、分类饼图、每日支出、分类排行）
- 🤖 智能洞察（基于历史数据的消费分析和预警建议）
- 📱 响应式设计（支持桌面和移动端）

## 🛠 技术栈

| 层级  | 技术                                                  |
| --- | --------------------------------------------------- |
| 前端  | Vue 3 + Vite + Vue Router + Pinia + Axios + ECharts |
| 后端  | Node.js + Express + JWT + express-validator + pg    |
| 数据库 | PostgreSQL（Supabase / 本地 PostgreSQL）            |
| 部署  | 腾讯云 CloudBase 云托管（国内可访问，单服务），数据库 Supabase |

## 📁 项目结构

```
smart-ledger/
├── docs/
│   └── 需求分析与设计.md      # 需求分析、功能设计、技术架构
├── database/
│   ├── init.sql               # MySQL 建表脚本（旧版，仅供参考）
│   └── init_postgres.sql      # PostgreSQL 建表脚本（当前版本使用）
├── server/
│   ├── package.json
│   ├── .env.example           # 环境变量模板
│   └── src/
│       ├── app.js             # 服务入口
│       ├── db.js              # 数据库连接池
│       ├── middleware/auth.js # JWT 认证中间件
│       ├── utils/helpers.js   # 工具函数
│       └── routes/            # API 路由（auth/categories/transactions/budgets/stats）
├── client/
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── views/             # 页面组件（Login/Layout/Dashboard/Add/Transactions/Analysis/Budgets）
│       ├── components/
│       ├── router/            # 路由配置 + 守卫
│       ├── store/             # Pinia 状态管理
│       ├── api/               # Axios 封装（Token 拦截器）
│       └── utils/             # 格式化工具
└── README.md
```

## 🚀 快速开始

### 1. 数据库初始化

```bash
# 本地 PostgreSQL：创建数据库并导入建表脚本
createdb smart_ledger
psql -d smart_ledger -f database/init_postgres.sql

# 或用 Supabase：在 SQL Editor 中粘贴执行 database/init_postgres.sql 的全部内容
```

### 2. 后端启动

```bash
cd server
npm install
cp .env.example .env
# 编辑 .env 填写数据库密码等配置
npm run dev
```

后端服务默认运行在 `http://localhost:3001`

### 3. 前端启动

```bash
cd client
npm install
npm run dev
```

前端默认运行在 `http://localhost:5173`

### 4. 配置 API 地址

在 `client/src/api/index.js` 中修改 `baseURL`：

- 本地开发：`/api`（需配置代理）或 `http://localhost:3001/api`
- 生产环境：填写后端部署地址

## 🌐 部署上线

详细的部署步骤请参考 [`docs/CloudBase部署指南.md`](docs/CloudBase部署指南.md)（**当前推荐方案**）：

> ⚠️ 平台变动说明：Vercel 默认域名在国内被 DNS 污染；Zeabur 已停运（2026-12-31 关闭）。国内稳定部署首选腾讯云 CloudBase。

1. **当前版本（PostgreSQL，强烈推荐）**：**腾讯云 CloudBase 云托管**（Dockerfile 单服务，Express 同时托管前端+后端，国内访问快且稳定）+ Supabase 数据库
   - 微信/QQ 登录、实名认证即可，默认域名国内可直接访问，环境变量只需 `DATABASE_URL` + `JWT_SECRET`
   - 备选：`docs/帽子云部署指南.md`、`docs/Koyeb部署指南.md`、`docs/Vercel全栈部署指南.md`（后两者国内访问受限）
2. **MySQL 版本**：如课程严格要求 MySQL，见 [`docs/线上部署操作清单.md`](docs/线上部署操作清单.md)（需切换回 MySQL 版后端）
3. **云服务器方案**：见 [`docs/部署指南.md`](docs/部署指南.md)

## 📖 API 接口一览

| 方法     | 路径                      | 说明           | 需要认证 |
| ------ | ----------------------- | ------------ | ---- |
| POST   | `/api/auth/register`    | 用户注册         | ❌    |
| POST   | `/api/auth/login`       | 用户登录         | ❌    |
| GET    | `/api/auth/me`          | 当前用户信息       | ✅    |
| GET    | `/api/categories`       | 获取分类列表       | ✅    |
| POST   | `/api/categories`       | 新增分类         | ✅    |
| PUT    | `/api/categories/:id`   | 更新分类         | ✅    |
| DELETE | `/api/categories/:id`   | 删除分类         | ✅    |
| GET    | `/api/transactions`     | 账目列表（支持筛选分页） | ✅    |
| POST   | `/api/transactions`     | 新增账目         | ✅    |
| PUT    | `/api/transactions/:id` | 更新账目         | ✅    |
| DELETE | `/api/transactions/:id` | 删除账目         | ✅    |
| GET    | `/api/budgets`          | 预算列表（含使用情况）  | ✅    |
| POST   | `/api/budgets`          | 设置预算         | ✅    |
| DELETE | `/api/budgets/:id`      | 删除预算         | ✅    |
| GET    | `/api/stats/summary`    | 月度收支汇总       | ✅    |
| GET    | `/api/stats/category`   | 分类占比         | ✅    |
| GET    | `/api/stats/trend`      | 收支趋势         | ✅    |
| GET    | `/api/stats/daily`      | 每日支出         | ✅    |
| GET    | `/api/stats/insights`   | 智能消费洞察       | ✅    |

## 📝 课程考核对应说明

| 考核要求     | 本作品实现                         |
| -------- | ----------------------------- |
| 前端 Vue3  | ✅ Vue 3 组合式 API + Vite        |
| 后端数据库 | ✅ Node.js/Express + PostgreSQL（Supabase）|
| 部署上线     | ✅ 支持免费平台部署（详见部署指南）            |
| 实用性      | ✅ 解决真实的个人财务管理痛点               |
| 创意性      | ✅ 智能消费洞察分析，自动识别异常支出           |

> ⚠️ 提示：当前版本数据库为 PostgreSQL（Supabase），而课程要求写的是 MySQL。两者都是主流关系型数据库、功能一致，但若老师严格核对"MySQL"字样，需切换回 MySQL 版本（找我用 MySQL 方案重新打包即可）。
