# ============================================
# 记账本 — 腾讯云开发 CloudBase 云托管 Dockerfile
# 单服务架构：Express 同时托管前端页面 + API
# ============================================

# ---------- 阶段 1：构建前端 ----------
FROM node:20-alpine AS frontend-build
WORKDIR /app/client
# 先复制依赖清单以利用 Docker 缓存
COPY client/package*.json ./
RUN npm install --no-audit --no-fund
COPY client/ ./
RUN npm run build

# ---------- 阶段 2：运行后端 ----------
FROM node:20-alpine
WORKDIR /app

# 复制后端依赖清单并安装生产依赖
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund

# 复制后端源码
COPY server/ ./server/
# 从阶段 1 拷贝前端构建产物到 client/dist
COPY --from=frontend-build /app/client/dist ./client/dist

# CloudBase 云托管通过环境变量注入 PORT（默认 3000）
ENV PORT=3000
EXPOSE 3000

# 启动 Express 单服务（同时提供前端页面和 /api 接口）
CMD ["node", "server/src/app.js"]
