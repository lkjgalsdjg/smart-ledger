const { Pool, types } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

// 让 pg 把 NUMERIC/DECIMAL 返回为 number（而非字符串），前端更好处理
types.setTypeParser(1700, (val) => parseFloat(val));
// DATE 类型返回 YYYY-MM-DD 字符串（避免转成 JS Date 导致时区差一天）；OID 1082 = date
types.setTypeParser(1082, (val) => val);

// Supabase 提供连接字符串 DATABASE_URL；本地开发可用 DB_* 分项配置
const connectionString = process.env.DATABASE_URL || undefined;

const poolConfig = connectionString
  ? {
      connectionString,
      // Supabase 强制 SSL
      ssl: { rejectUnauthorized: false },
      max: 10,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'smart_ledger',
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
      max: 10,
    };

const pool = new Pool(poolConfig);

// 兼容层：模拟 mysql2 的 execute(sql, params) -> [rows, meta]
// 让路由代码尽量少改动：INSERT 自动补 RETURNING id 以拿到 insertId
async function execute(sql, params = []) {
  let finalSql = sql.trim();
  if (/^INSERT/i.test(finalSql) && !/RETURNING/i.test(finalSql)) {
    finalSql = finalSql.replace(/;?$/, '') + ' RETURNING id';
  }
  const result = await pool.query(finalSql, params);
  const meta = {
    insertId: result.rows[0]?.id,
    affectedRows: result.rowCount,
  };
  // 模拟 mysql2：INSERT 时第一个元素是带 insertId 的对象；SELECT 时是数据行数组
  if (/^INSERT/i.test(finalSql)) return [meta, meta];
  return [result.rows, meta];
}

// 测试连接
async function testConnection() {
  try {
    await pool.query('SELECT 1');
    console.log('✅ PostgreSQL 数据库连接成功');
  } catch (err) {
    console.error('❌ PostgreSQL 数据库连接失败:', err.message);
    console.error('   请检查 DATABASE_URL 或 .env 中的数据库配置');
  }
}

module.exports = { pool, execute, testConnection };
