// setup-db.js
require('dotenv').config({ path: __dirname + '/.env' });
const { Client } = require('pg');

const client = new Client({
    connectionString: process.env.DATABASE_URL,
});

async function setup() {
    try {
        console.log("Connecting to Neon...");
        await client.connect();

        console.log("Creating 'users' table...");
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                balance NUMERIC NOT NULL
            );
        `);

        console.log("Inserting test data...");
        await client.query(`
            INSERT INTO users (username, balance) VALUES
            ('user1', 100),
            ('user2', 200),
            ('user3', 300),
            ('user4', 400),
            ('user5', 500)
            ON CONFLICT (username) DO NOTHING;
        `);

        console.log("✅ Database setup complete!");
    } catch (error) {
        console.error("❌ Error setting up database:", error.message);
    } finally {
        await client.end();
    }
}

setup();