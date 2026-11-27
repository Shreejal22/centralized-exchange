// generate-por.js
// Generates Merkle Tree from 5 fake users, publishes root to Sepolia contract, and exports proofs.json
require('dotenv').config({ path: __dirname + '/.env' });
const { ethers } = require('ethers');
const { MerkleTree } = require('merkletreejs');
const fs = require('fs');
const path = require('path');

// 5 Mock Users with Sepolia testnet addresses & balances
const MOCK_USERS = [
    {
        id: 'user1',
        address: '0x71C8350137793a0885b03673755448114570E430',
        balance: 100, // 100 Sepolia USDT / ETH units
        asset: 'Sepolia ETH'
    },
    {
        id: 'user2',
        address: '0x2546BcD3c84621e976D8185a91A922aE77ECEc30',
        balance: 200,
        asset: 'Sepolia ETH'
    },
    {
        id: 'user3',
        address: '0xbDA5747bFD65F08deb54cb465eB87D40e51B197E',
        balance: 300,
        asset: 'Sepolia ETH'
    },
    {
        id: 'user4',
        address: '0xdD2FD4581271e230360230F9337D5c0430Bf44C0',
        balance: 400,
        asset: 'Sepolia ETH'
    },
    {
        id: 'user5',
        address: '0x8626f6940E2eb28930eFb4CeF49B2d1F2C9C1199',
        balance: 500,
        asset: 'Sepolia ETH'
    }
];

// ABI for ObsidianPoR (supporting both updateMerkleRoot and publishRoot)
const POR_ABI = [
    'function updateMerkleRoot(bytes32 _root, uint256 _totalCustomerBalance, uint256 _totalExchangeBalance) external',
    'function publishRoot(bytes32 _newRoot, uint256 _assets, uint256 _liabilities) external',
    'function latestMerkleRoot() view returns (bytes32)',
    'function latestRoot() view returns (bytes32)',
    'function totalCustomerBalance() view returns (uint256)',
    'function totalExchangeBalance() view returns (uint256)',
    'function totalAssets() view returns (uint256)',
    'function totalLiabilities() view returns (uint256)'
];

function hashUserLeaf(user) {
    // Hash Address (or ID) + Balance: keccak256(abi.encodePacked(address/id, balance))
    const idOrAddr = user.address || user.id;
    return ethers.solidityPackedKeccak256(
        ['string', 'uint256'],
        [String(idOrAddr), BigInt(Math.floor(user.balance))]
    );
}

async function main() {
    console.log('====================================================');
    console.log('🚀 Obsidian Proof of Reserves (PoR) Pipeline');
    console.log('====================================================');

    // 1. Hash the user data (Address + Balance) to create leaves
    console.log('\n1. Hashing 5 User Accounts (Address + Balance)...');
    const leaves = MOCK_USERS.map((user) => {
        const leaf = hashUserLeaf(user);
        console.log(`   - User [${user.id}] (${user.address.slice(0, 8)}...${user.address.slice(-6)}): Balance ${user.balance} => Leaf ${leaf.slice(0, 16)}...`);
        return leaf;
    });

    // 2. Build Merkle Tree & obtain root
    console.log('\n2. Building Merkle Tree...');
    const tree = new MerkleTree(leaves, ethers.keccak256, { sortPairs: true });
    const root = tree.getHexRoot();
    console.log('   ✅ Computed Merkle Root:', root);

    // 3. Compute balances & 105% exchange reserves
    const totalCustomerBalance = MOCK_USERS.reduce((sum, u) => sum + u.balance, 0);
    const totalExchangeBalance = Math.round(totalCustomerBalance * 1.05); // Customer Balance + 5%
    const reserveRatio = ((totalExchangeBalance / totalCustomerBalance) * 100).toFixed(2);

    console.log('\n3. Reserve Calculations:');
    console.log(`   - Total Customer Liabilities: ${totalCustomerBalance} units`);
    console.log(`   - Total Audited Exchange Reserves: ${totalExchangeBalance} units`);
    console.log(`   - Solvency Reserve Ratio: ${reserveRatio}% (100% Fully Backed + 5% Buffer)`);

    // 4. Generate Merkle proofs for each user
    console.log('\n4. Generating Individual Merkle Proofs...');
    const proofs = {};
    MOCK_USERS.forEach((user, idx) => {
        const leaf = leaves[idx];
        const hexProof = tree.getHexProof(leaf);
        const isValid = tree.verify(hexProof, leaf, root);

        proofs[user.id] = {
            id: user.id,
            address: user.address,
            balance: user.balance,
            asset: user.asset,
            leaf: leaf,
            proof: hexProof,
            verified: isValid,
            merkleRoot: root,
            timestamp: new Date().toISOString()
        };

        console.log(`   - Proof for ${user.id}: ${hexProof.length} sibling hashes [Locally Verified: ${isValid ? 'VALID' : 'INVALID'}]`);
    });

    // Save proofs to JSON
    const proofsFile = path.join(__dirname, 'proofs.json');
    fs.writeFileSync(proofsFile, JSON.stringify(proofs, null, 2));
    console.log(`\n💾 Saved proofs for ${MOCK_USERS.length} users to: ${proofsFile}`);

    // Sync to frontend/public for UI instant testing
    const frontendProofs = path.join(__dirname, '../frontend/public/proofs.json');
    try {
        fs.writeFileSync(frontendProofs, JSON.stringify(proofs, null, 2));
        console.log(`💾 Synced proofs to frontend/public/proofs.json`);
    } catch (_) {}

    // 5. Connect to Sepolia and publish root to contract
    const rpcUrl = process.env.ALCHEMY_SEPOLIA_URL || process.env.RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';
    const contractAddress = process.env.CONTRACT_ADDRESS;
    const privateKey = process.env.PRIVATE_KEY;

    if (!contractAddress || !privateKey) {
        console.log('\n⚠️ CONTRACT_ADDRESS or PRIVATE_KEY not configured in .env. Skipping on-chain publish.');
        return;
    }

    console.log('\n5. Publishing On-Chain to Ethereum Sepolia...');
    console.log('   - RPC Endpoint:', rpcUrl.replace(/\/v2\/.*$/, '/v2/[HIDDEN_KEY]'));
    console.log('   - Contract Address:', contractAddress);

    try {
        const provider = new ethers.JsonRpcProvider(rpcUrl);
        const wallet = new ethers.Wallet(privateKey, provider);
        console.log('   - Submitter Wallet:', wallet.address);

        const balance = await provider.getBalance(wallet.address);
        console.log('   - Wallet Balance:', ethers.formatEther(balance), 'Sepolia ETH');

        const contract = new ethers.Contract(contractAddress, POR_ABI, wallet);

        // Try updateMerkleRoot first, fallback to publishRoot
        let tx;
        try {
            console.log('   - Calling updateMerkleRoot...');
            tx = await contract.updateMerkleRoot(
                root,
                BigInt(totalCustomerBalance),
                BigInt(totalExchangeBalance)
            );
        } catch (callErr) {
            console.log('   - updateMerkleRoot not present on target contract, falling back to publishRoot...');
            tx = await contract.publishRoot(
                root,
                BigInt(totalExchangeBalance),
                BigInt(totalCustomerBalance)
            );
        }

        console.log(`   🚀 Transaction Broadcasted! Tx Hash: ${tx.hash}`);
        console.log(`   🔗 Sepolia Etherscan: https://sepolia.etherscan.io/tx/${tx.hash}`);
        console.log('   ⏳ Waiting for block confirmation...');

        const receipt = await tx.wait(1);
        console.log(`   ✅ Confirmed in Block #${receipt.blockNumber}! Gas Used: ${receipt.gasUsed.toString()}`);
        console.log('\n🎉 PoR update successfully published to Ethereum Sepolia!');
    } catch (err) {
        console.error('❌ Error publishing to Sepolia:', err.message);
    }
}

if (require.main === module) {
    main();
}

module.exports = {
    MOCK_USERS,
    hashUserLeaf,
    main
};
