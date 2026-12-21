-- ============================================
-- 智账本 (Smart Ledger) 数据库初始化脚本
-- MySQL 8.0+ / MariaDB 10.5+
-- 注意：导入时请使用 utf8mb4 字符集，命令示例：
--   mysql -u root --default-character-set=utf8mb4 < init.sql
-- ============================================

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS smart_ledger
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE smart_ledger;

-- -------------------------------------------
-- 1. 用户表
-- -------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE COMMENT '用户名',
  email         VARCHAR(100) NOT NULL UNIQUE COMMENT '邮箱',
  password_hash VARCHAR(255) NOT NULL COMMENT 'bcrypt 加密后的密码',
  avatar        VARCHAR(255) DEFAULT NULL COMMENT '头像URL(可选)',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_username (username),
  INDEX idx_email (email)
) ENGINE=InnoDB COMMENT='用户表';

-- -------------------------------------------
-- 2. 分类表
-- -------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL COMMENT '所属用户ID',
  name       VARCHAR(50)  NOT NULL COMMENT '分类名称',
  type       ENUM('expense','income') NOT NULL COMMENT '类型: expense支出 / income收入',
  icon       VARCHAR(50)  DEFAULT '💰' COMMENT '图标(emoji)',
  color      VARCHAR(20)  DEFAULT '#409EFF' COMMENT '分类颜色',
  is_default TINYINT(1)   DEFAULT 0 COMMENT '是否系统默认分类',
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_type (user_id, type)
) ENGINE=InnoDB COMMENT='收支分类表';

-- -------------------------------------------
-- 3. 账目表
-- -------------------------------------------
CREATE TABLE IF NOT EXISTS transactions (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED   NOT NULL COMMENT '所属用户ID',
  category_id INT UNSIGNED   NOT NULL COMMENT '分类ID',
  amount      DECIMAL(12,2)  NOT NULL COMMENT '金额(正数)',
  type        ENUM('expense','income') NOT NULL COMMENT '类型',
  note        VARCHAR(200)   DEFAULT '' COMMENT '备注',
  trans_date  DATE           NOT NULL COMMENT '交易日期',
  created_at  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  INDEX idx_user_date (user_id, trans_date DESC),
  INDEX idx_user_category (user_id, category_id),
  INDEX idx_user_type_date (user_id, type, trans_date)
) ENGINE=InnoDB COMMENT='账目记录表';

-- -------------------------------------------
-- 4. 预算表
-- -------------------------------------------
CREATE TABLE IF NOT EXISTS budgets (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED  NOT NULL COMMENT '所属用户ID',
  category_id INT UNSIGNED  DEFAULT NULL COMMENT '分类ID(NULL表示总预算)',
  month       CHAR(7)       NOT NULL COMMENT '预算月份(格式: 2026-12)',
  amount      DECIMAL(12,2) NOT NULL COMMENT '预算金额',
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
  UNIQUE KEY uk_user_cat_month (user_id, category_id, month),
  INDEX idx_user_month (user_id, month)
) ENGINE=InnoDB COMMENT='预算表';

-- ============================================
-- 初始化数据：为新用户插入默认分类的存储过程
-- ============================================
DELIMITER $$

CREATE PROCEDURE IF NOT EXISTS sp_init_user_categories(IN p_user_id INT UNSIGNED)
BEGIN
  -- 支出默认分类
  INSERT INTO categories (user_id, name, type, icon, color, is_default) VALUES
    (p_user_id, '餐饮',   'expense', '🍜', '#FF6B6B', 1),
    (p_user_id, '交通',   'expense', '🚌', '#4ECDC4', 1),
    (p_user_id, '购物',   'expense', '🛒', '#45B7D1', 1),
    (p_user_id, '居住',   'expense', '🏠', '#96CEB4', 1),
    (p_user_id, '娱乐',   'expense', '🎮', '#FFEAA7', 1),
    (p_user_id, '医疗',   'expense', '💊', '#DDA0DD', 1),
    (p_user_id, '教育',   'expense', '📚', '#98D8C8', 1),
    (p_user_id, '其他支出','expense', '📦', '#A0A0A0', 1);
  -- 收入默认分类
  INSERT INTO categories (user_id, name, type, icon, color, is_default) VALUES
    (p_user_id, '工资',   'income', '💼', '#2ECC71', 1),
    (p_user_id, '兼职',   'income', '💪', '#27AE60', 1),
    (p_user_id, '理财',   'income', '📈', '#1ABC9C', 1),
    (p_user_id, '其他收入','income', '🎁', '#A0A0A0', 1);
END$$

DELIMITER ;
