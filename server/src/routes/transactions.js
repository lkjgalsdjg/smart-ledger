const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const { execute } = require('../db');
const { auth } = require('../middleware/auth');
const { success, error, asyncHandler, formatDate } = require('../utils/helpers');

const router = express.Router();
router.use(auth);

// 查询账目列表（支持筛选和分页）
router.get('/', [
  query('type').optional().isIn(['expense', 'income']).withMessage('无效的账目类型'),
  query('category_id').optional().isInt({ min: 1 }),
  query('start_date').optional().isDate().withMessage('开始日期格式不正确'),
  query('end_date').optional().isDate().withMessage('结束日期格式不正确'),
  query('keyword').optional().isString(),
  query('page').optional().isInt({ min: 1 }),
  query('page_size').optional().isInt({ min: 1, max: 100 }),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return error(res, errors.array()[0].msg, 400);

  const { type, category_id, start_date, end_date, keyword, page = 1, page_size = 50 } = req.query;
  const limit = parseInt(page_size);
  const offset = (parseInt(page) - 1) * limit;

  // 动态构建 WHERE，占位符用 $n
  let where = 'WHERE t.user_id = $1';
  const params = [req.user.id];
  const addCond = (sql, val) => {
    params.push(val);
    where += ` AND ${sql.replace('?', `$${params.length}`)}`;
  };

  if (type) addCond('t.type = ?', type);
  if (category_id) addCond('t.category_id = ?', category_id);
  if (start_date) addCond('t.trans_date >= ?', start_date);
  if (end_date) addCond('t.trans_date <= ?', end_date);
  if (keyword) addCond('t.note LIKE ?', `%${keyword}%`);

  const [countRows] = await execute(
    `SELECT COUNT(*) as total FROM transactions t ${where}`, params
  );

  const [rows] = await execute(
    `SELECT t.id, t.amount, t.type, t.note, t.trans_date,
            c.id as category_id, c.name as category_name, c.icon as category_icon, c.color as category_color
     FROM transactions t
     JOIN categories c ON t.category_id = c.id
     ${where}
     ORDER BY t.trans_date DESC, t.created_at DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return success(res, {
    list: rows,
    total: Number(countRows[0].total),
    page: parseInt(page),
    page_size: limit,
  });
}));

// 新增账目
router.post('/', [
  body('amount').isFloat({ min: 0.01 }).withMessage('金额必须大于0'),
  body('category_id').isInt({ min: 1 }).withMessage('请选择分类'),
  body('type').isIn(['expense', 'income']).withMessage('无效的账目类型'),
  body('trans_date').optional().isDate().withMessage('日期格式不正确'),
  body('note').optional().isString().isLength({ max: 200 }),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return error(res, errors.array()[0].msg, 400);

  const { amount, category_id, type, note, trans_date } = req.body;

  const [cats] = await execute(
    'SELECT id, type FROM categories WHERE id = $1 AND user_id = $2',
    [category_id, req.user.id]
  );
  if (cats.length === 0) return error(res, '分类不存在或无权限', 404);
  if (cats[0].type !== type) return error(res, '分类类型与账目类型不匹配', 400);

  const [result] = await execute(
    `INSERT INTO transactions (user_id, category_id, amount, type, note, trans_date)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [req.user.id, category_id, amount, type, note || '', trans_date || formatDate(new Date())]
  );

  return success(res, { id: result.insertId }, '记一笔成功', 201);
}));

// 批量删除
router.delete('/batch', [
  body('ids').isArray({ min: 1 }).withMessage('请选择要删除的账目'),
], asyncHandler(async (req, res) => {
  const ids = req.body.ids;
  const placeholders = ids.map((_, i) => `$${i + 1}`).join(',');
  const [, meta] = await execute(
    `DELETE FROM transactions WHERE id IN (${placeholders}) AND user_id = $${ids.length + 1}`,
    [...ids, req.user.id]
  );
  return success(res, { deleted: meta.affectedRows }, '批量删除成功');
}));

// 更新账目
router.put('/:id', [
  param('id').isInt({ min: 1 }),
  body('amount').isFloat({ min: 0.01 }).withMessage('金额必须大于0'),
  body('category_id').isInt({ min: 1 }),
  body('type').isIn(['expense', 'income']),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return error(res, errors.array()[0].msg, 400);

  const { amount, category_id, type, note, trans_date } = req.body;

  const [cats] = await execute(
    'SELECT type FROM categories WHERE id = $1 AND user_id = $2',
    [category_id, req.user.id]
  );
  if (cats.length === 0 || cats[0].type !== type) {
    return error(res, '分类无效或类型不匹配', 400);
  }

  const [, meta] = await execute(
    `UPDATE transactions SET amount = $1, category_id = $2, type = $3, note = $4, trans_date = $5
     WHERE id = $6 AND user_id = $7`,
    [amount, category_id, type, note || '', trans_date, req.params.id, req.user.id]
  );
  if (meta.affectedRows === 0) return error(res, '账目不存在或无权限', 404);
  return success(res, null, '更新成功');
}));

// 删除账目
router.delete('/:id', [
  param('id').isInt({ min: 1 }),
], asyncHandler(async (req, res) => {
  const [, meta] = await execute(
    'DELETE FROM transactions WHERE id = $1 AND user_id = $2',
    [req.params.id, req.user.id]
  );
  if (meta.affectedRows === 0) return error(res, '账目不存在或无权限', 404);
  return success(res, null, '删除成功');
}));

module.exports = router;
