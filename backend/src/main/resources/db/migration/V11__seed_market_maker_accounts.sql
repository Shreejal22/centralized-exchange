-- V11: Seed High-Liquidity Market Maker & Taker Accounts

-- 0. Ensure role column exists on users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'USER';

SELECT setval(pg_get_serial_sequence('wallets', 'id'), COALESCE((SELECT MAX(id) FROM wallets), 1));
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1));

-- 1. Ensure User 3 (Bot Taker) exists
INSERT INTO users (id, username, email, password_hash, role)
VALUES (3, 'bot_taker', 'bot_taker@exchange.internal', '$2a$10$dummyhashformmbot0000000000000000000000000000000000000', 'USER')
ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username;

-- 2. Ensure Wallets exist for User 1, 2, 3
INSERT INTO wallets (user_id)
VALUES (1), (2), (3)
ON CONFLICT (user_id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('wallets', 'id'), COALESCE((SELECT MAX(id) FROM wallets), 1));
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1));

-- 3. Top up Balances for User 1 (MM Bid), User 2 (MM Ask), User 3 (Taker)
INSERT INTO balances (wallet_id, asset_id, available, reserved)
SELECT
    w.id,
    a.id,
    CASE
        WHEN a.symbol = 'USDT' THEN 1000000.0000000000
        WHEN a.symbol = 'BTC' THEN 100.0000000000
        ELSE 10000.0000000000
    END,
    0.0000000000
FROM wallets w
CROSS JOIN assets a
WHERE w.user_id IN (1, 2, 3) AND a.symbol IN ('BTC', 'USDT')
ON CONFLICT (wallet_id, asset_id) DO UPDATE
SET available = GREATEST(balances.available, EXCLUDED.available),
    reserved = 0.0000000000;

-- 4. Clean up any historical orphaned NEW / PARTIALLY_FILLED test orders
UPDATE orders
SET status = 'CANCELED'
WHERE status IN ('NEW', 'PARTIALLY_FILLED');
