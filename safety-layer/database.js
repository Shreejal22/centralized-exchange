// database.js
require('dotenv').config({ path: __dirname + '/.env' });
const { Client } = require('pg');

const DEFAULT_USERS = [
    { id: 'user1', username: 'user1', address: '0x1111111111111111111111111111111111111111', balance: 100 },
    { id: 'user2', username: 'user2', address: '0x2222222222222222222222222222222222222222', balance: 200 },
    { id: 'user3', username: 'user3', address: '0x3333333333333333333333333333333333333333', balance: 300 },
    { id: 'user4', username: 'user4', address: '0x4444444444444444444444444444444444444444', balance: 400 },
    { id: 'user5', username: 'user5', address: '0x5555555555555555555555555555555555555555', balance: 500 }
];

async function getBalancesFromDB() {
    if (!process.env.DATABASE_URL) {
        console.warn('⚠️ [PoR DB] DATABASE_URL not found, using default 5 test users');
        return DEFAULT_USERS;
    }

    const client = new Client({ connectionString: process.env.DATABASE_URL });
    try {
        await client.connect();
        const res = await client.query('SELECT id, username, balance FROM users ORDER BY id ASC');
        await client.end();

        if (res.rows && res.rows.length > 0) {
            return res.rows.map((row, idx) => ({
                id: row.username || `user${row.id || idx + 1}`,
                username: row.username || `user${row.id || idx + 1}`,
                address: DEFAULT_USERS[idx % DEFAULT_USERS.length].address,
                balance: parseFloat(row.balance)
            }));
        }
        return DEFAULT_USERS;
    } catch (err) {
        console.warn('⚠️ [PoR DB] Failed to query Neon Postgres, falling back to mock users:', err.message);
        try { await client.end(); } catch (_) {}
        return DEFAULT_USERS;
    }
}

module.exports = { getBalancesFromDB, DEFAULT_USERS };