/**
 * Vercel Serverless Function 统一入口
 * 所有 /api/* 请求经 vercel.json 重写到这里，由 Express app 处理
 * 直接复用 server/src/app.js 导出的 app，保持本地与线上完全一致
 */
const app = require('../server/src/app');

// Vercel 要求导出一个 (req, res) => void 的 handler，Express app 本身就是
module.exports = app;
