-- ============================================
-- 智账本 (Smart Ledger) PostgreSQL 建表脚本
-- 适用于 Supabase / 原生 PostgreSQL 12+
-- 使用：Supabase 控制台 → SQL Editor → New query → 粘贴全部执行
-- ============================================

-- 1. 用户表
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  email         VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  avatar        VARCHAR(255),
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 2. 分类表
CREATE TABLE IF NOT EXISTS categories (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       VARCHAR(50)  NOT NULL,
  type       VARCHAR(10)  NOT NULL CHECK (type IN ('expense', 'income')),
  icon       VARCHAR(50)  DEFAULT '💰',
  color      VARCHAR(20)  DEFAULT '#409EFF',
  is_default BOOLEAN      DEFAULT FALSE,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_categories_user_type ON categories(user_id, type);

-- 3. 账目表
CREATE TABLE IF NOT EXISTS transactions (
  id          BIGSERIAL    PRIMARY KEY,
  user_id     INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER      NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  amount      NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  type        VARCHAR(10)  NOT NULL CHECK (type IN ('expense', 'income')),
  note        VARCHAR(200) DEFAULT '',
  trans_date  DATE         NOT NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_trans_user_date ON transactions(user_id, trans_date DESC);
CREATE INDEX IF NOT EXISTS idx_trans_user_cat ON transactions(user_id, category_id);
CREATE INDEX IF NOT EXISTS idx_trans_user_type_date ON transactions(user_id, type, trans_date);

-- 4. 预算表
CREATE TABLE IF NOT EXISTS budgets (
  id          SERIAL       PRIMARY KEY,
  user_id     INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER      REFERENCES categories(id) ON DELETE CASCADE,
  month       VARCHAR(7)   NOT NULL,
  amount      NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- 用 COALESCE 表达式索引实现「总预算(category_id为NULL)」也能唯一约束，支持 UPSERT
CREATE UNIQUE INDEX IF NOT EXISTS uk_budget_user_cat_month
  ON budgets (user_id, COALESCE(category_id, 0), month);
CREATE INDEX IF NOT EXISTS idx_budget_user_month ON budgets(user_id, month);

-- 自动更新 updated_at 的触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated ON users;
CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_transactions_updated ON transactions;
CREATE TRIGGER trg_transactions_updated BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_budgets_updated ON budgets;
CREATE TRIGGER trg_budgets_updated BEFORE UPDATE ON budgets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
