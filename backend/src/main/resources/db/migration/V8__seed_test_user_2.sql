-- 1. Create a Second Test User (ID 2) for matching engine cross-trade tests
INSERT INTO users (id, username, email, password_hash)
VALUES
    (2, 'testuser2', 'test2@example.com', 'dummyhash')
    ON CONFLICT (id) DO NOTHING;

-- 2. Create a Wallet for Test User 2
INSERT INTO wallets (user_id)
VALUES (2)
    ON CONFLICT (user_id) DO NOTHING;

-- 3. Give Test User 2 100,000 USDT and 10 BTC
INSERT INTO balances (wallet_id, asset_id, available, reserved)
SELECT
    (SELECT id FROM wallets WHERE user_id = 2),
    id,
    CASE
        WHEN symbol = 'USDT' THEN 100000.0000000000
        WHEN symbol = 'BTC' THEN 10.0000000000
        ELSE 0
        END,
    0
FROM assets
WHERE symbol IN ('BTC', 'USDT')
    ON CONFLICT (wallet_id, asset_id) DO NOTHING;
