-- 1. Insert the Assets (BTC and USDT)
INSERT INTO assets (symbol, name)
VALUES
    ('BTC', 'Bitcoin'),
    ('USDT', 'Tether')
    ON CONFLICT (symbol) DO NOTHING;

-- 2. Insert the Trading Pair (using the IDs from the assets table)
INSERT INTO trading_pairs (symbol, base_asset_id, quote_asset_id)
SELECT
    'BTC_USDT',
    (SELECT id FROM assets WHERE symbol = 'BTC'),
    (SELECT id FROM assets WHERE symbol = 'USDT')
    ON CONFLICT (symbol) DO NOTHING;

-- 3. Create a Test User (ID 1)
INSERT INTO users (id, username, email, password_hash)
VALUES
    (1, 'testuser', 'test@example.com', 'dummyhash')
    ON CONFLICT (id) DO NOTHING;

-- 4. Create a Wallet for the Test User
INSERT INTO wallets (id, user_id)
VALUES
    (1, 1)
    ON CONFLICT (user_id) DO NOTHING;

-- 5. Give the Test User 100,000 USDT and 10 BTC
INSERT INTO balances (wallet_id, asset_id, available, reserved)
SELECT
    1,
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