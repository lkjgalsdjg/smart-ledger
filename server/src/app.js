const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const { testConnection } = require('./db');

dotenv.config();

// 前端构建产物目录（Zeabur 单服务部署时由 Express 直接托管）
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 请求日志（开发环境）
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`${new Date().toLocaleTimeString()} ${req.method} ${req.path}`);
    next();
  });
}

// 路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/budgets', require('./routes/budgets'));
app.use('/api/stats', require('./routes/stats'));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '记账本服务运行正常', timestamp: new Date().toISOString() });
});

// 托管前端静态文件（Zeabur 单服务部署：前后端同域名）
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
}

// SPA fallback：非 /api 的 GET 请求返回 index.html（支持 Vue Router history 模式）
app.get(/^\/(?!api\/).*/, (req, res, next) => {
  const indexPath = path.join(CLIENT_DIST, 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  next();
});

// 404 处理（仅 API 请求走到这里）
app.use((req, res) => {
  res.status(404).json({ code: 1, message: '接口不存在', data: null });
});

// 全局错误处理
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ code: 1, message: '服务器内部错误', data: null });
});

// 启动本地服务（仅本地开发直接运行时；Vercel Serverless 下由 api/index.js 引入，不监听端口）
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 记账本服务已启动: http://localhost:${PORT}`);
    console.log(`📚 健康检查: http://localhost:${PORT}/api/health`);
    console.log(`🗄️  数据库: PostgreSQL${process.env.DATABASE_URL ? ' (Supabase)' : ' (本地)'}`);
    testConnection();
  });
}

// 导出 app 供 Vercel Serverless Function 使用
module.exports = app;
