// merkle.js
// Step 1: Merkle Tree & Proof Generation using ethers v6 and merkletreejs
require('dotenv').config({ path: __dirname + '/.env' });
const { MerkleTree } = require('merkletreejs');
const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');
const { getBalancesFromDB } = require('./database');

/**
 * Computes a deterministic leaf hash matching Solidity keccak256(abi.encodePacked(id, balance))
 * @param {string} id User ID, username, or Ethereum address
 * @param {number|bigint|string} balance User balance in testnet units
 * @returns {string} 32-byte hex string (0x...)
 */
function hashLeaf(id, balance) {
    const balInt = BigInt(Math.floor(Number(balance)));
    return ethers.solidityPackedKeccak256(['string', 'uint256'], [String(id), balInt]);
}

/**
 * Generates Merkle Tree, calculates balances, saves proofs.json, and returns summary
 */
async function generateMerkleTree() {
    console.log('🌲 [PoR] Fetching balances from Postgres database...');
    const users = await getBalancesFromDB();

    if (!users || users.length === 0) {
        throw new Error('No users found to generate Merkle tree.');
    }

    console.log(`👤 [PoR] Loaded ${users.length} users:`);
    users.forEach((u) => console.log(`   - ${u.id || u.username}: ${u.balance} USDT / ETH`));

    // 1. Create leaves using keccak256(abi.encodePacked(id, balance))
    const leaves = users.map((u) => hashLeaf(u.id || u.username, u.balance));

    // 2. Build Merkle Tree with sorted pairs
    const tree = new MerkleTree(leaves, ethers.keccak256, { sortPairs: true });
    const root = tree.getHexRoot();

    console.log('🔑 [PoR] Computed Merkle Root:', root);

    // 3. Calculate Balances
    const totalCustomerBalance = users.reduce((sum, u) => sum + Number(u.balance), 0);
    // Mock 105% exchange reserves (+5% excess backing)
    const totalExchangeBalance = Math.round(totalCustomerBalance * 1.05);

    // 4. Generate individual Merkle proofs for each user
    const proofs = {};
    users.forEach((user, idx) => {
        const userId = String(user.id || user.username);
        const leaf = leaves[idx];
        const hexProof = tree.getHexProof(leaf);

        // Verify locally to guarantee 100% mathematical validity
        const isValid = tree.verify(hexProof, leaf, root);

        proofs[userId] = {
            id: userId,
            username: user.username || userId,
            address: user.address || `0x${'0'.repeat(39)}${idx + 1}`,
            balance: Number(user.balance),
            balanceStr: `${userId}:${user.balance}`,
            leaf: leaf,
            proof: hexProof,
            verified: isValid,
            merkleRoot: root,
            timestamp: new Date().toISOString()
        };
    });

    // 5. Save proofs to JSON file
    const proofsPath = path.join(__dirname, 'proofs.json');
    fs.writeFileSync(proofsPath, JSON.stringify(proofs, null, 2));
    console.log(`💾 [PoR] Saved proofs to ${proofsPath}`);

    // Also write to frontend/public for frontend 1-click verification demo
    const frontendPublicPath = path.join(__dirname, '../frontend/public/proofs.json');
    try {
        fs.writeFileSync(frontendPublicPath, JSON.stringify(proofs, null, 2));
        console.log(`💾 [PoR] Copied proofs to frontend/public/proofs.json`);
    } catch (_) {}

    return {
        root,
        totalCustomerBalance,
        totalExchangeBalance,
        proofs,
        users,
        tree
    };
}

module.exports = {
    hashLeaf,
    generateMerkleTree
};

if (require.main === module) {
    generateMerkleTree()
        .then((res) => {
            console.log('✅ [PoR] Merkle generation complete!');
            console.log('   Root:', res.root);
            console.log('   Customer Balances:', res.totalCustomerBalance);
            console.log('   Exchange Reserves:', res.totalExchangeBalance);
        })
        .catch((err) => {
            console.error('❌ [PoR] Generation failed:', err);
            process.exit(1);
        });
}