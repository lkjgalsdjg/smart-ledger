// 格式化金额为 ¥xxx.xx
export function formatMoney(value) {
  const num = Number(value) || 0;
  return '¥' + num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// 简写金额（用于卡片）
export function shortMoney(value) {
  const num = Number(value) || 0;
  if (num >= 10000) return '¥' + (num / 10000).toFixed(1) + '万';
  return formatMoney(num);
}

// 格式化日期为友好显示
export function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const toStr = (x) => `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;
  if (toStr(d) === toStr(today)) return '今天';
  if (toStr(d) === toStr(yesterday)) return '昨天';
  return `${d.getMonth()+1}月${d.getDate()}日`;
}

// 获取当前月份
export function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
