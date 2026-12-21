const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { execute } = require('../db');
const { auth } = require('../middleware/auth');
const { success, error, asyncHandler } = require('../utils/helpers');

const router = express.Router();
router.use(auth);

// 获取所有分类
router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await execute(
    'SELECT id, name, type, icon, color, is_default FROM categories WHERE user_id = $1 ORDER BY type, id',
    [req.user.id]
  );
  return success(res, rows);
}));

// 新增分类
router.post('/', [
  body('name').trim().notEmpty().withMessage('分类名称不能为空').isLength({ max: 20 }).withMessage('分类名称最多20字'),
  body('type').isIn(['expense', 'income']).withMessage('分类类型必须是 expense 或 income'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return error(res, errors.array()[0].msg, 400);

  const { name, type, icon, color } = req.body;
  const [result] = await execute(
    'INSERT INTO categories (user_id, name, type, icon, color) VALUES ($1, $2, $3, $4, $5)',
    [req.user.id, name, type, icon || '💰', color || '#409EFF']
  );
  return success(res, { id: result.insertId, name, type }, '分类创建成功', 201);
}));

// 更新分类
router.put('/:id', [
  param('id').isInt({ min: 1 }).withMessage('无效的分类ID'),
  body('name').trim().notEmpty().withMessage('分类名称不能为空'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return error(res, errors.array()[0].msg, 400);

  const { name, icon, color } = req.body;
  const [, meta] = await execute(
    'UPDATE categories SET name = $1, icon = $2, color = $3 WHERE id = $4 AND user_id = $5',
    [name, icon, color, req.params.id, req.user.id]
  );
  if (meta.affectedRows === 0) return error(res, '分类不存在或无权限', 404);
  return success(res, null, '分类更新成功');
}));

// 删除分类
router.delete('/:id', [
  param('id').isInt({ min: 1 }).withMessage('无效的分类ID'),
], asyncHandler(async (req, res) => {
  const [usage] = await execute(
    'SELECT COUNT(*) as cnt FROM transactions WHERE category_id = $1 AND user_id = $2',
    [req.params.id, req.user.id]
  );
  if (Number(usage[0].cnt) > 0) {
    return error(res, '该分类下存在账目记录，请先转移或删除相关账目', 400);
  }

  const [, meta] = await execute(
    'DELETE FROM categories WHERE id = $1 AND user_id = $2 AND is_default = FALSE',
    [req.params.id, req.user.id]
  );
  if (meta.affectedRows === 0) return error(res, '分类不存在、是默认分类或无权限', 404);
  return success(res, null, '分类删除成功');
}));

module.exports = router;
