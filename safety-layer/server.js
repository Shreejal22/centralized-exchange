// server.js
// Step 4: Express API for Frontend PoR verification & on-chain stats
require('dotenv').config({ path: __dirname + '/.env' });
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

const app = express();
app.use(cors());
app.use(express.json());

// Serve static verification tester if needed
app.use(express.static(__dirname));

const POR_ABI = [
    'function latestMerkleRoot() view returns (bytes32)',
    'function latestRoot() view returns (bytes32)',
    'function totalCustomerBalance() view returns (uint256)',
    'function totalExchangeBalance() view returns (uint256)',
    'function totalAssets() view returns (uint256)',
    'function totalLiabilities() view returns (uint256)',
    'function lastUpdated() view returns (uint256)'
];

const rpcUrl = process.env.ALCHEMY_SEPOLIA_URL || process.env.RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';
const contractAddress = process.env.CONTRACT_ADDRESS || '0xA7b616C9B6F8D9809A661D57dE66eb11c121C770';

/**
 * Helper to fetch on-chain state directly from Sepolia
 */
async function fetchOnChainData() {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const contract = new ethers.Contract(contractAddress, POR_ABI, provider);

    let root = '0x0000000000000000000000000000000000000000000000000000000000000000';
    let customerBal = 0n;
    let exchangeBal = 0n;
    let timestamp = Math.floor(Date.now() / 1000);

    // Read root
    try {
        root = await contract.latestMerkleRoot();
    } catch (_) {
        try {
            root = await contract.latestRoot();
        } catch (_) {}
    }

    // Read customer liabilities
    try {
        customerBal = await contract.totalCustomerBalance();
    } catch (_) {
        try {
            customerBal = await contract.totalLiabilities();
        } catch (_) {}
    }

    // Read exchange reserves
    try {
        exchangeBal = await contract.totalExchangeBalance();
    } catch (_) {
        try {
            exchangeBal = await contract.totalAssets();
        } catch (_) {}
    }

    try {
        timestamp = Number(await contract.lastUpdated());
    } catch (_) {}

    const cNum = Number(customerBal);
    const eNum = Number(exchangeBal);
    const ratio = cNum > 0 ? ((eNum / cNum) * 100).toFixed(2) : '100.00';

    return {
        root,
        totalCustomerBalance: cNum,
        totalExchangeBalance: eNum,
        reserveRatio: `${ratio}%`,
        isSolvent: eNum >= cNum,
        contractAddress,
        hotWalletAddress: '0x0b751CB7aD22550Fd50206C21C9f15ED48BA84d8',
        coldVaultAddress: '0x47a2D3deb3EEEe0B1D2537B7b5a15D846A62d69e',
        network: 'Ethereum Sepolia (ChainID: 11155111)',
        etherscanUrl: `https://sepolia.etherscan.io/address/${contractAddress}`,
        timestamp: new Date(timestamp * 1000).toISOString()
    };
}

/**
 * Helper to read proofs.json
 */
function getProofs() {
    const proofsPath = path.join(__dirname, 'proofs.json');
    if (!fs.existsSync(proofsPath)) {
        throw new Error('Proofs not generated yet. Please run generate-por.js first.');
    }
    return JSON.parse(fs.readFileSync(proofsPath, 'utf8'));
}

/**
 * GET /api/por-stats
 * Returns live on-chain PoR metrics directly from Ethereum Sepolia
 */
app.get('/api/por-stats', async (req, res) => {
    try {
        const stats = await fetchOnChainData();
        res.json(stats);
    } catch (err) {
        console.error('Error fetching on-chain stats:', err);
        res.status(500).json({ error: 'Failed to fetch on-chain stats', details: err.message });
    }
});

/**
 * GET /api/proof/:id
 * Returns the specific Merkle proof for a given user ID
 */
app.get('/api/proof/:id', (req, res) => {
    const userId = req.params.id;
    try {
        const proofs = getProofs();
        const userProof = proofs[userId];

        if (!userProof) {
            return res.status(404).json({
                error: `User proof for '${userId}' not found in latest Merkle snapshot.`,
                availableUsers: Object.keys(proofs)
            });
        }

        res.json({
            success: true,
            user: userId,
            ...userProof
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * GET /api/get-proof (Legacy query param endpoint support e.g. ?user=user1)
 */
app.get('/api/get-proof', (req, res) => {
    const userId = req.query.user || req.query.id;
    if (!userId) {
        return res.status(400).json({ error: 'Please provide user query parameter' });
    }
    try {
        const proofs = getProofs();
        const userProof = proofs[userId];
        if (!userProof) {
            return res.status(404).json({
                error: `User '${userId}' not found in latest snapshot`,
                availableUsers: Object.keys(proofs)
            });
        }
        res.json({
            user: userId,
            proof: userProof
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/**
 * GET /api/proofs
 * Returns all generated proofs and users for quick testing
 */
app.get('/api/proofs', (req, res) => {
    try {
        const proofs = getProofs();
        res.json(proofs);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`🚀 Obsidian PoR API server running at http://localhost:${PORT}`);
        console.log(`   - Stats endpoint: http://localhost:${PORT}/api/por-stats`);
        console.log(`   - Proof endpoint: http://localhost:${PORT}/api/proof/user1`);
    });
}

module.exports = app;