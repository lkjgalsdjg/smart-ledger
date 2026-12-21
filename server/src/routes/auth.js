const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { execute } = require('../db');
const { success, error, asyncHandler } = require('../utils/helpers');

const router = express.Router();

const registerRules = [
  body('username').trim().isLength({ min: 3, max: 30 }).withMessage('用户名长度需为3-30个字符'),
  body('email').isEmail().withMessage('邮箱格式不正确'),
  body('password').isLength({ min: 6 }).withMessage('密码长度至少6位'),
];

// 注册
router.post('/register', registerRules, asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return error(res, errors.array()[0].msg, 400);
  }

  const { username, email, password } = req.body;

  const [existing] = await execute(
    'SELECT id FROM users WHERE username = $1 OR email = $2',
    [username, email]
  );
  if (existing.length > 0) {
    return error(res, '用户名或邮箱已被注册', 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const [result] = await execute(
    'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3)',
    [username, email, hashedPassword]
  );

  // 初始化默认分类（代码直接插入，兼容所有数据库）
  const uid = result.insertId;
  const defaultCategories = [
    ['餐饮', 'expense', '🍜', '#FF6B6B'],
    ['交通', 'expense', '🚌', '#4ECDC4'],
    ['购物', 'expense', '🛒', '#45B7D1'],
    ['居住', 'expense', '🏠', '#96CEB4'],
    ['娱乐', 'expense', '🎮', '#FFEAA7'],
    ['医疗', 'expense', '💊', '#DDA0DD'],
    ['教育', 'expense', '📚', '#98D8C8'],
    ['其他支出', 'expense', '📦', '#A0A0A0'],
    ['工资', 'income', '💼', '#2ECC71'],
    ['兼职', 'income', '💪', '#27AE60'],
    ['理财', 'income', '📈', '#1ABC9C'],
    ['其他收入', 'income', '🎁', '#A0A0A0'],
  ];
  for (const [name, type, icon, color] of defaultCategories) {
    await execute(
      'INSERT INTO categories (user_id, name, type, icon, color, is_default) VALUES ($1, $2, $3, $4, $5, TRUE)',
      [uid, name, type, icon, color]
    );
  }

  const token = jwt.sign(
    { id: uid, username },
    process.env.JWT_SECRET || 'smart-ledger-secret-key-2026-change-in-production',
    { expiresIn: process.env.JWT_EXPIRES || '30d' }
  );

  return success(res, {
    token,
    user: { id: uid, username, email },
  }, '注册成功', 201);
}));

// 登录
router.post('/login', [
  body('account').notEmpty().withMessage('请输入用户名或邮箱'),
  body('password').notEmpty().withMessage('请输入密码'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return error(res, errors.array()[0].msg, 400);
  }

  const { account, password } = req.body;

  const [users] = await execute(
    'SELECT * FROM users WHERE username = $1 OR email = $2',
    [account, account]
  );

  if (users.length === 0) {
    return error(res, '用户不存在', 404);
  }

  const user = users[0];
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return error(res, '密码错误', 401);
  }

  const token = jwt.sign(
    { id: user.id, username: user.username },
    process.env.JWT_SECRET || 'smart-ledger-secret-key-2026-change-in-production',
    { expiresIn: process.env.JWT_EXPIRES || '30d' }
  );

  return success(res, {
    token,
    user: { id: user.id, username: user.username, email: user.email },
  }, '登录成功');
}));

// 当前用户
router.get('/me', require('../middleware/auth').auth, asyncHandler(async (req, res) => {
  const [users] = await execute(
    'SELECT id, username, email, avatar, created_at FROM users WHERE id = $1',
    [req.user.id]
  );
  if (users.length === 0) {
    return error(res, '用户不存在', 404);
  }
  return success(res, users[0]);
}));

module.exports = router;
