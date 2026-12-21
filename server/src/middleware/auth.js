const jwt = require('jsonwebtoken');

// JWT 认证中间件
function auth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ code: 1, message: '未提供认证令牌，请先登录', data: null });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'smart-ledger-secret-key-2026-change-in-production');
    req.user = decoded; // { id, username }
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ code: 1, message: '登录已过期，请重新登录', data: null });
    }
    return res.status(401).json({ code: 1, message: '认证令牌无效', data: null });
  }
}

module.exports = { auth };
