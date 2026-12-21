// 统一成功响应
function success(res, data, message = 'success', code = 200) {
  return res.status(code).json({
    code: 0,
    message,
    data,
  });
}

// 统一错误响应
function error(res, message, code = 400) {
  return res.status(code).json({
    code: 1,
    message,
    data: null,
  });
}

// 异步路由包装器（自动捕获异常）
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// 格式化日期为 YYYY-MM-DD
function formatDate(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// 获取当前月份 YYYY-MM
function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

module.exports = { success, error, asyncHandler, formatDate, currentMonth };
