const express = require('express');
const { query, validationResult } = require('express-validator');
const { execute } = require('../db');
const { auth } = require('../middleware/auth');
const { success, error, asyncHandler, currentMonth } = require('../utils/helpers');

const router = express.Router();
router.use(auth);

// 月度收支汇总
router.get('/summary', [
  query('month').optional().matches(/^\d{4}-\d{2}$/),
], asyncHandler(async (req, res) => {
  const month = req.query.month || currentMonth();

  const [rows] = await execute(
    `SELECT type, COALESCE(SUM(amount), 0) as total, COUNT(*) as count
     FROM transactions
     WHERE user_id = $1 AND TO_CHAR(trans_date, 'YYYY-MM') = $2
     GROUP BY type`,
    [req.user.id, month]
  );

  const result = { month, income: 0, expense: 0, income_count: 0, expense_count: 0 };
  for (const row of rows) {
    if (row.type === 'income') {
      result.income = Number(row.total);
      result.income_count = Number(row.count);
    } else {
      result.expense = Number(row.total);
      result.expense_count = Number(row.count);
    }
  }
  result.balance = Math.round((result.income - result.expense) * 100) / 100;

  return success(res, result);
}));

// 分类占比
router.get('/category', [
  query('month').optional().matches(/^\d{4}-\d{2}$/),
  query('type').optional().isIn(['expense', 'income']),
], asyncHandler(async (req, res) => {
  const month = req.query.month || currentMonth();
  const type = req.query.type || 'expense';

  const [rows] = await execute(
    `SELECT c.name, c.icon, c.color, COALESCE(SUM(t.amount), 0) as value
     FROM categories c
     LEFT JOIN transactions t ON t.category_id = c.id
       AND t.user_id = c.user_id
       AND TO_CHAR(t.trans_date, 'YYYY-MM') = $1
     WHERE c.user_id = $2 AND c.type = $3
     GROUP BY c.id, c.name, c.icon, c.color
     HAVING COALESCE(SUM(t.amount), 0) > 0
     ORDER BY value DESC`,
    [month, req.user.id, type]
  );

  return success(res, rows);
}));

// 收支趋势（近 N 个月）
router.get('/trend', [
  query('months').optional().isInt({ min: 1, max: 24 }),
], asyncHandler(async (req, res) => {
  const months = parseInt(req.query.months) || 6;

  const monthList = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    monthList.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  const placeholders = monthList.map((_, i) => `$${i + 2}`).join(',');
  const [rows] = await execute(
    `SELECT TO_CHAR(trans_date, 'YYYY-MM') as month, type, SUM(amount) as total
     FROM transactions
     WHERE user_id = $1 AND TO_CHAR(trans_date, 'YYYY-MM') IN (${placeholders})
     GROUP BY 1, 2
     ORDER BY 1`,
    [req.user.id, ...monthList]
  );

  const data = monthList.map(m => {
    const monthData = { month: m, income: 0, expense: 0 };
    for (const row of rows) {
      if (row.month === m) monthData[row.type] = Number(row.total);
    }
    return monthData;
  });

  return success(res, data);
}));

// 每日支出趋势（当月）
router.get('/daily', [
  query('month').optional().matches(/^\d{4}-\d{2}$/),
], asyncHandler(async (req, res) => {
  const month = req.query.month || currentMonth();

  const [rows] = await execute(
    `SELECT EXTRACT(DAY FROM trans_date)::int as day, SUM(amount) as total
     FROM transactions
     WHERE user_id = $1 AND type = 'expense' AND TO_CHAR(trans_date, 'YYYY-MM') = $2
     GROUP BY 1
     ORDER BY 1`,
    [req.user.id, month]
  );

  return success(res, rows.map(r => ({ day: r.day, amount: Number(r.total) })));
}));

// 消费洞察
router.get('/insights', [
  query('month').optional().matches(/^\d{4}-\d{2}$/),
], asyncHandler(async (req, res) => {
  const month = req.query.month || currentMonth();

  const [y, m] = month.split('-').map(Number);
  const prevDate = new Date(y, m - 2, 1);
  const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  const [rows] = await execute(
    `SELECT c.name, c.color, c.icon,
            SUM(CASE WHEN TO_CHAR(t.trans_date, 'YYYY-MM') = $1 THEN t.amount ELSE 0 END) as current,
            SUM(CASE WHEN TO_CHAR(t.trans_date, 'YYYY-MM') = $2 THEN t.amount ELSE 0 END) as previous
     FROM categories c
     JOIN transactions t ON t.category_id = c.id AND t.user_id = c.user_id
     WHERE c.user_id = $3 AND c.type = 'expense'
       AND TO_CHAR(t.trans_date, 'YYYY-MM') IN ($1, $2)
     GROUP BY c.id, c.name, c.color, c.icon
     HAVING SUM(CASE WHEN TO_CHAR(t.trans_date, 'YYYY-MM') = $1 THEN t.amount ELSE 0 END) > 0`,
    [month, prevMonth, req.user.id]
  );

  const insights = [];
  for (const row of rows) {
    const cur = Number(row.current);
    const prev = Number(row.previous);

    if (prev > 0) {
      const change = Math.round(((cur - prev) / prev) * 100);
      if (change > 30) {
        insights.push({
          type: 'warning', icon: '⚠️', title: `${row.name}支出明显增加`,
          detail: `本月 ${row.name} 支出 ¥${cur.toFixed(2)}，较上月增长 ${change}%，建议关注`,
        });
      } else if (change < -30) {
        insights.push({
          type: 'good', icon: '👍', title: `${row.name}支出有效控制`,
          detail: `本月 ${row.name} 支出 ¥${cur.toFixed(2)}，较上月下降 ${Math.abs(change)}%，继续保持`,
        });
      }
    }

    if (cur > 1000 && row.name === '餐饮') {
      insights.push({
        type: 'info', icon: '🍜', title: '餐饮支出较高',
        detail: `本月餐饮支出 ¥${cur.toFixed(2)}，可以尝试自己做饭来节省开支`,
      });
    }
  }

  const [budgetRows] = await execute(
    `SELECT c.name, b.amount as budget, COALESCE(SUM(t.amount), 0) as used
     FROM budgets b
     JOIN categories c ON b.category_id = c.id
     LEFT JOIN transactions t ON t.category_id = c.id AND t.user_id = c.user_id
       AND TO_CHAR(t.trans_date, 'YYYY-MM') = $1
     WHERE b.user_id = $2 AND b.month = $3 AND b.category_id IS NOT NULL
     GROUP BY b.id, c.name, b.amount`,
    [month, req.user.id, month]
  );

  for (const row of budgetRows) {
    const pct = Math.round((Number(row.used) / Number(row.budget)) * 100);
    if (pct >= 80) {
      insights.push({
        type: 'warning', icon: '🚨', title: `${row.name}预算即将用尽`,
        detail: `已使用预算的 ${pct}%，剩余 ¥${(Number(row.budget) - Number(row.used)).toFixed(2)}`,
      });
    }
  }

  if (insights.length === 0) {
    insights.push({
      type: 'info', icon: '✅', title: '财务状况稳定',
      detail: '本月各项支出平稳，没有明显异常，继续保持！',
    });
  }

  return success(res, insights);
}));

module.exports = router;
