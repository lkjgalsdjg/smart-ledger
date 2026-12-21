const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const { execute } = require('../db');
const { auth } = require('../middleware/auth');
const { success, error, asyncHandler, currentMonth } = require('../utils/helpers');

const router = express.Router();
router.use(auth);

// 获取指定月份的预算（含使用情况）
router.get('/', [
  query('month').optional().matches(/^\d{4}-\d{2}$/).withMessage('月份格式应为 YYYY-MM'),
], asyncHandler(async (req, res) => {
  const month = req.query.month || currentMonth();

  const [rows] = await execute(
    `SELECT b.id, b.amount, b.month,
            c.id as category_id, c.name as category_name, c.icon as category_icon, c.color as category_color
     FROM budgets b
     LEFT JOIN categories c ON b.category_id = c.id
     WHERE b.user_id = $1 AND b.month = $2
     ORDER BY (b.category_id IS NOT NULL), c.id`,
    [req.user.id, month]
  );

  // 计算每个预算的已用金额
  for (const row of rows) {
    let sql = `SELECT COALESCE(SUM(amount), 0) as used FROM transactions
               WHERE user_id = $1 AND type = 'expense' AND TO_CHAR(trans_date, 'YYYY-MM') = $2`;
    const params = [req.user.id, month];
    if (row.category_id) {
      sql += ' AND category_id = $3';
      params.push(row.category_id);
    }
    const [used] = await execute(sql, params);
    row.used = Number(used[0].used);
    row.percentage = row.amount > 0 ? Math.round((row.used / row.amount) * 100) : 0;
  }

  return success(res, { month, budgets: rows });
}));

// 设置/更新预算（UPSERT）
router.post('/', [
  body('month').matches(/^\d{4}-\d{2}$/).withMessage('月份格式应为 YYYY-MM'),
  body('amount').isFloat({ min: 0 }).withMessage('预算金额不能为负数'),
  body('category_id').optional({ nullable: true }).isInt({ min: 1 }),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return error(res, errors.array()[0].msg, 400);

  const { month, amount, category_id = null } = req.body;

  if (category_id) {
    const [cats] = await execute(
      'SELECT id FROM categories WHERE id = $1 AND user_id = $2 AND type = $3',
      [category_id, req.user.id, 'expense']
    );
    if (cats.length === 0) return error(res, '支出分类不存在或无权限', 404);
  }

  // 用表达式索引 uk_budget_user_cat_month 做 UPSERT，兼容总预算(category_id为NULL)
  await execute(
    `INSERT INTO budgets (user_id, category_id, month, amount) VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, COALESCE(category_id, 0), month)
     DO UPDATE SET amount = EXCLUDED.amount, updated_at = CURRENT_TIMESTAMP`,
    [req.user.id, category_id, month, amount]
  );

  return success(res, null, '预算设置成功');
}));

// 删除预算
router.delete('/:id', [
  param('id').isInt({ min: 1 }),
], asyncHandler(async (req, res) => {
  const [, meta] = await execute(
    'DELETE FROM budgets WHERE id = $1 AND user_id = $2',
    [req.params.id, req.user.id]
  );
  if (meta.affectedRows === 0) return error(res, '预算不存在或无权限', 404);
  return success(res, null, '预算删除成功');
}));

module.exports = router;
