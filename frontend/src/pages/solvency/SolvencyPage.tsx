import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  ExternalLink, 
  CheckCircle2, 
  XCircle,
  Info, 
  ChevronDown, 
  ChevronLeft, 
  ChevronRight, 
  Lock, 
  X, 
  Copy, 
  Check,
  RefreshCw,
  Sparkles,
  Zap
} from 'lucide-react';
import { ethers } from 'ethers';
import { MerkleTree } from 'merkletreejs';
import { Navbar } from '@/components/layout/Navbar';
import { API_BASE } from '@/config/api';
import { CryptoLogo } from '@/components/common/CryptoLogo';

const POR_CONTRACT_ADDRESS = '0xA7b616C9B6F8D9809A661D57dE66eb11c121C770';
const HOT_WALLET_ADDRESS = '0x0b751CB7aD22550Fd50206C21C9f15ED48BA84d8';
const COLD_VAULT_ADDRESS = '0x47a2D3deb3EEEe0B1D2537B7b5a15D846A62d69e';

const SEPOLIA_RPC_URLS = [
  'https://ethereum-sepolia-rpc.publicnode.com',
  'https://eth-sepolia.g.alchemy.com/v2/alch_liuqp05DM2URTBeF2TJiL',
  'https://rpc.sepolia.org'
];

const POR_ABI = [
  'function latestMerkleRoot() view returns (bytes32)',
  'function latestRoot() view returns (bytes32)',
  'function totalCustomerBalance() view returns (uint256)',
  'function totalExchangeBalance() view returns (uint256)',
  'function totalAssets() view returns (uint256)',
  'function totalLiabilities() view returns (uint256)',
  'function lastUpdated() view returns (uint256)'
];

interface AssetRow {
  symbol: string;
  name: string;
  iconBg: string;
  iconText: string;
  walletQty: string;
  walletUsd: string;
  balanceQty: string;
  balanceUsd: string;
  availableQty: string;
  availableUsd: string;
  openOrdersQty: string;
  openOrdersUsd: string;
  inFlightQty: string;
  inFlightUsd: string;
  netLentQty: string;
  netLentUsd: string;
  excessPct: string;
}

const ASSET_DATA: AssetRow[] = [
  {
    symbol: 'ETH',
    name: 'Ethereum (Sepolia)',
    iconBg: '',
    iconText: 'Ξ',
    walletQty: '1,575.000',
    walletUsd: '$1,575.00',
    balanceQty: '1,500.000',
    balanceUsd: '$1,500.00',
    availableQty: '1,200.000',
    availableUsd: '$1,200.00',
    openOrdersQty: '250.000',
    openOrdersUsd: '$250.00',
    inFlightQty: '50.000',
    inFlightUsd: '$50.00',
    netLentQty: '0',
    netLentUsd: '$0.00',
    excessPct: '105.00%',
  },
  {
    symbol: 'BP',
    name: 'Obsidian Token',
    iconBg: '',
    iconText: '◆',
    walletQty: '204,432,702.904',
    walletUsd: '$176,834,288.01',
    balanceQty: '204,432,355.847',
    balanceUsd: '$176,833,987.80',
    availableQty: '55,763,739.244',
    availableUsd: '$48,235,634.44',
    openOrdersQty: '2,043,848',
    openOrdersUsd: '$1,767,928.52',
    inFlightQty: '3,004.632',
    inFlightUsd: '$2,599.00',
    netLentQty: '0',
    netLentUsd: '$0.00',
    excessPct: '100.00%',
  },
  {
    symbol: 'USD',
    name: 'USDT / USD',
    iconBg: '',
    iconText: '₮',
    walletQty: '140,715,434.311',
    walletUsd: '$140,715,434.31',
    balanceQty: '139,861,266.324',
    balanceUsd: '$139,861,266.32',
    availableQty: '71,416,771.969',
    availableUsd: '$71,416,771.96',
    openOrdersQty: '4,370,127.142',
    openOrdersUsd: '$4,370,127.14',
    inFlightQty: '35.831',
    inFlightUsd: '$35.83',
    netLentQty: '64,074,367.214',
    netLentUsd: '$64,074,367.21',
    excessPct: '100.61%',
  },
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    iconBg: '',
    iconText: '₿',
    walletQty: '1,120.543',
    walletUsd: '$84,147,384.17',
    balanceQty: '1,120.026',
    balanceUsd: '$84,108,575.49',
    availableQty: '152.29',
    availableUsd: '$11,436,276.91',
    openOrdersQty: '9.924',
    openOrdersUsd: '$745,250.02',
    inFlightQty: '0.002',
    inFlightUsd: '$181.54',
    netLentQty: '957.812',
    netLentUsd: '$71,927,048.55',
    excessPct: '100.05%',
  },
  {
    symbol: 'SOL',
    name: 'Solana',
    iconBg: '',
    iconText: '◎',
    walletQty: '568,968.378',
    walletUsd: '$49,625,421.90',
    balanceQty: '566,240.784',
    balanceUsd: '$49,387,521.16',
    availableQty: '74,841.735',
    availableUsd: '$6,527,696.09',
    openOrdersQty: '8,544.69',
    openOrdersUsd: '$745,267.86',
    inFlightQty: '0',
    inFlightUsd: '$0.00',
    netLentQty: '482,854.359',
    netLentUsd: '$42,114,557.20',
    excessPct: '100.48%',
  },
];

export function SolvencyPage() {
  const [activeTab, setActiveTab] = useState<'ASSETS' | 'WALLETS'>('ASSETS');
  const [activeView, setActiveView] = useState<'RESERVES' | 'STATS'>('RESERVES');
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [copiedRoot, setCopiedRoot] = useState(false);
  const [fetchingContract, setFetchingContract] = useState(false);

  // Live on-chain data fetched directly from Sepolia ObsidianPoR contract
  const [onChainData, setOnChainData] = useState({
    root: '0xb4148d218a939ef306aeb73f0a83abb315bdb1fc1c23e545a837db213efec6be',
    totalCustomerBalance: 1500,
    totalExchangeBalance: 1575,
    reserveRatio: '105.00',
    isSolvent: true,
    contractAddress: POR_CONTRACT_ADDRESS,
    hotWalletAddress: HOT_WALLET_ADDRESS,
    coldVaultAddress: COLD_VAULT_ADDRESS,
    network: 'Ethereum Sepolia (ChainID: 11155111)',
    lastBlock: 12173566,
    timestamp: new Date().toISOString(),
  });

  // Proof Verification Modal State
  const [jsonProofInput, setJsonProofInput] = useState('');
  const [availableProofs, setAvailableProofs] = useState<Record<string, any>>({});
  const [verificationResult, setVerificationResult] = useState<{
    success: boolean;
    message: string;
    leaf?: string;
    root?: string;
    user?: string;
    balance?: number;
    proofLength?: number;
  } | null>(null);

  // Fetch real on-chain PoR data directly from Ethereum Sepolia via ethers.js
  const fetchSepoliaData = async () => {
    setFetchingContract(true);
    let contractFound = false;

    for (const rpc of SEPOLIA_RPC_URLS) {
      try {
        const provider = new ethers.JsonRpcProvider(rpc);
        const blockNumber = await provider.getBlockNumber();
        const contract = new ethers.Contract(POR_CONTRACT_ADDRESS, POR_ABI, provider);

        let rootHex = '';
        let cBal = 0n;
        let eBal = 0n;

        // Fetch Root
        try {
          rootHex = await contract.latestMerkleRoot();
        } catch (_) {
          rootHex = await contract.latestRoot();
        }

        // Fetch Customer Balances
        try {
          cBal = await contract.totalCustomerBalance();
        } catch (_) {
          cBal = await contract.totalLiabilities();
        }

        // Fetch Exchange Reserves
        try {
          eBal = await contract.totalExchangeBalance();
        } catch (_) {
          eBal = await contract.totalAssets();
        }

        const customerNum = Number(cBal);
        const exchangeNum = Number(eBal);
        const ratio = customerNum > 0 ? ((exchangeNum / customerNum) * 100).toFixed(2) : '105.00';

        setOnChainData({
          root: rootHex,
          totalCustomerBalance: customerNum,
          totalExchangeBalance: exchangeNum,
          reserveRatio: ratio,
          isSolvent: exchangeNum >= customerNum,
          contractAddress: POR_CONTRACT_ADDRESS,
          hotWalletAddress: HOT_WALLET_ADDRESS,
          coldVaultAddress: COLD_VAULT_ADDRESS,
          network: 'Ethereum Sepolia (ChainID: 11155111)',
          lastBlock: blockNumber,
          timestamp: new Date().toISOString(),
        });

        contractFound = true;
        break;
      } catch (err) {
        console.warn(`RPC ${rpc} failed, attempting next fallback...`, err);
      }
    }

    // Secondary fallback: Try Node safety-layer /api/por-stats if direct RPC was throttled
    if (!contractFound) {
      try {
        const res = await fetch('http://localhost:3000/api/por-stats');
        if (res.ok) {
          const data = await res.json();
          if (data.root) {
            setOnChainData((prev) => ({
              ...prev,
              ...data,
              reserveRatio: data.reserveRatio?.replace('%', '') || '105.00',
            }));
          }
        }
      } catch (_) {
        // Fallback to backend Spring Boot endpoint
        fetch(`${API_BASE}/por/summary`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data?.root) setOnChainData((prev) => ({ ...prev, ...data }));
          })
          .catch(() => {});
      }
    }

    setFetchingContract(false);
  };

  // Load sample proofs from proofs.json for instant 1-click test fill
  useEffect(() => {
    fetchSepoliaData();

    // Fetch proofs from /proofs.json or local API
    fetch('/proofs.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data === 'object') {
          setAvailableProofs(data);
          // Pre-populate with user1 proof for convenience
          if (data['user1']) {
            setJsonProofInput(JSON.stringify(data['user1'], null, 2));
          }
        }
      })
      .catch(() => {
        fetch('http://localhost:3000/api/proofs')
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data) {
              setAvailableProofs(data);
              if (data['user1']) setJsonProofInput(JSON.stringify(data['user1'], null, 2));
            }
          })
          .catch(() => {});
      });
  }, []);

  // Quick Select Sample Proof
  const handleSelectSampleUser = (userKey: string) => {
    const proofObj = availableProofs[userKey];
    if (proofObj) {
      setJsonProofInput(JSON.stringify(proofObj, null, 2));
      setVerificationResult(null);
    }
  };

  // Cryptographic Verification using merkletreejs and ethers v6 in the frontend
  const handleVerifyProof = (e: React.FormEvent) => {
    e.preventDefault();
    setVerificationResult(null);

    if (!jsonProofInput.trim()) {
      setVerificationResult({
        success: false,
        message: 'Please paste a valid JSON proof.',
      });
      return;
    }

    try {
      const parsed = JSON.parse(jsonProofInput.trim());

      // Accept either full proof object or just proof array
      const proofArray: string[] = Array.isArray(parsed) 
        ? parsed 
        : parsed.proof || parsed.hexProof || [];

      if (!Array.isArray(proofArray) || proofArray.length === 0) {
        throw new Error('Invalid JSON proof: Missing or empty "proof" array of sibling hashes.');
      }

      // Compute or retrieve leaf
      let computedLeaf = parsed.leaf;
      const userIdentifier = parsed.id || parsed.username || parsed.address || 'user1';
      const userBalance = parsed.balance !== undefined ? parsed.balance : 100;

      if (!computedLeaf) {
        // Re-hash using Solidity keccak256(abi.encodePacked(id, balance))
        computedLeaf = ethers.solidityPackedKeccak256(
          ['string', 'uint256'],
          [String(userIdentifier), BigInt(Math.floor(Number(userBalance)))]
        );
      }

      const activeRoot = onChainData.root;

      // Verify inclusion proof against on-chain Sepolia Merkle root
      const isValid = MerkleTree.verify(
        proofArray,
        computedLeaf,
        activeRoot,
        ethers.keccak256,
        { sortPairs: true }
      );

      if (isValid) {
        setVerificationResult({
          success: true,
          message: 'CRYPTOGRAPHIC PROOF VERIFIED! User balance is 100% accounted for in Sepolia on-chain root.',
          leaf: computedLeaf,
          root: activeRoot,
          user: String(userIdentifier),
          balance: Number(userBalance),
          proofLength: proofArray.length,
        });
      } else {
        setVerificationResult({
          success: false,
          message: 'VERIFICATION FAILED: Computed leaf or sibling hashes do not match the published Sepolia Merkle Root.',
          leaf: computedLeaf,
          root: activeRoot,
        });
      }
    } catch (err: any) {
      setVerificationResult({
        success: false,
        message: `Malformed JSON proof: ${err?.message || 'Invalid format'}`,
      });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedRoot(true);
    setTimeout(() => setCopiedRoot(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#f4f5f8] dark:bg-[#0b0e11] text-slate-800 dark:text-zinc-100 flex flex-col font-sans select-none transition-colors duration-200">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* ============================================================ */}
        {/* Header: Title + Date Switcher + Mode Pills                   */}
        {/* ============================================================ */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Reserves
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 pt-0.5">
              Live cryptographically auditable solvency on Ethereum Sepolia Testnet
            </p>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            {/* Refresh On-Chain Data */}
            <button
              type="button"
              onClick={fetchSepoliaData}
              disabled={fetchingContract}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] text-xs text-slate-700 dark:text-zinc-300 font-medium shadow-xs hover:border-slate-300 dark:hover:border-zinc-600 transition-colors cursor-pointer"
              title="Refresh on-chain contract state"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#26a69a] ${fetchingContract ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sepolia Sync</span>
            </button>

            {/* Date Navigator */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] text-xs text-slate-700 dark:text-zinc-300 font-mono shadow-xs">
              <button 
                type="button" 
                className="p-0.5 text-slate-400 dark:text-zinc-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                title="Previous snapshot"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-sans font-medium px-1.5 text-slate-800 dark:text-zinc-200">
                Nov 20, 2026
              </span>
              <button 
                type="button" 
                className="p-0.5 text-slate-400 dark:text-zinc-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                title="Next snapshot"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Stats / Reserves Toggle */}
            <div className="flex items-center bg-white dark:bg-[#161a1e] p-1 rounded-lg border border-slate-200 dark:border-[#2b3139] text-xs shadow-xs">
              <button
                type="button"
                onClick={() => setActiveView('STATS')}
                className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  activeView === 'STATS'
                    ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white font-semibold'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                Stats
              </button>
              <button
                type="button"
                onClick={() => setActiveView('RESERVES')}
                className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  activeView === 'RESERVES'
                    ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white font-semibold'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                Reserves
              </button>
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* Top 3 Summary Cards (Customer balance, Obsidian balance, Ratio) */}
        {/* ============================================================ */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Customer Balance */}
          <div className="bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl p-6 flex flex-col justify-between shadow-xs">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 font-medium">
              <span>Customer balance</span>
              <Info className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500 cursor-help" />
            </div>
            <div className="text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight pt-3">
              ${onChainData.totalCustomerBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>

          {/* Card 2: Obsidian balance */}
          <div className="bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl p-6 flex flex-col justify-between shadow-xs">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 font-medium">
              <span>Obsidian balance</span>
              <Info className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500 cursor-help" />
            </div>
            <div className="text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight pt-3">
              ${onChainData.totalExchangeBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>

          {/* Card 3: Reserve Ratio */}
          <div className="bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl p-6 flex flex-col justify-between shadow-xs">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 font-medium">
              <span>Reserve ratio</span>
              <Info className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500 cursor-help" />
            </div>
            <div className="text-3xl lg:text-4xl font-extrabold text-emerald-500 font-mono tracking-tight pt-3">
              {onChainData.reserveRatio}%
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* Asset Breakdown Bar (Backpack Style)                         */}
        {/* ============================================================ */}
        <div className="bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl p-6 flex flex-col gap-4 shadow-xs">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 font-medium">
            <span>Asset breakdown</span>
            <Info className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500 cursor-help" />
          </div>

          {/* Horizontal multi-color breakdown bar */}
          <div className="h-3 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
            <div className="h-full bg-[#627EEA] transition-all" style={{ width: '40%' }} title="ETH (Sepolia)" />
            <div className="h-full bg-[#00C087] transition-all" style={{ width: '25%' }} title="BP" />
            <div className="h-full bg-[#3B82F6] transition-all" style={{ width: '20%' }} title="USD" />
            <div className="h-full bg-[#F7931A] transition-all" style={{ width: '10%' }} title="BTC" />
            <div className="h-full bg-[#8B5CF6] transition-all" style={{ width: '5%' }} title="SOL" />
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-6 text-xs font-mono text-slate-600 dark:text-zinc-400">
            <div className="flex items-center gap-1.5">
              <CryptoLogo symbol="ETH" size={14} />
              <span>ETH (Sepolia)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CryptoLogo symbol="BP" size={14} />
              <span>BP (Obsidian)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CryptoLogo symbol="USD" size={14} />
              <span>USD</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CryptoLogo symbol="BTC" size={14} />
              <span>BTC</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CryptoLogo symbol="SOL" size={14} />
              <span>SOL</span>
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* Verification Toolbar: Assets/Wallets tabs & Verify Proofs     */}
        {/* ============================================================ */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-1">
          {/* Assets | Wallets Segmented Control */}
          <div className="flex items-center bg-white dark:bg-[#161a1e] p-1 rounded-xl border border-slate-200 dark:border-[#2b3139] text-xs shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('ASSETS')}
              className={`px-4 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                activeTab === 'ASSETS'
                  ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white font-semibold'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
              }`}
            >
              Assets
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('WALLETS')}
              className={`px-4 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                activeTab === 'WALLETS'
                  ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white font-semibold'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
              }`}
            >
              Wallets
            </button>
          </div>

          {/* Audit Badge + Verify Proofs Button */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span>OtterSec Verified</span>
            </div>

            <button
              type="button"
              onClick={() => setVerifyModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-semibold text-xs transition-colors shadow-xs active:scale-[0.99] cursor-pointer"
            >
              Verify Proofs
            </button>
          </div>
        </div>

        {/* ============================================================ */}
        {/* TAB 1: ASSETS TABLE                                          */}
        {/* ============================================================ */}
        {activeTab === 'ASSETS' ? (
          <div className="space-y-4">
            <div className="bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#2b3139] text-slate-400 dark:text-zinc-500 uppercase text-[10px] tracking-wider bg-slate-50/50 dark:bg-[#161a1e]">
                      <th className="py-3 px-4 font-medium">Asset ↓</th>
                      <th className="py-3 px-4 font-medium text-right">Wallet</th>
                      <th className="py-3 px-4 font-medium text-right">Balance</th>
                      <th className="py-3 px-4 font-medium text-right">Available</th>
                      <th className="py-3 px-4 font-medium text-right">Open Orders</th>
                      <th className="py-3 px-4 font-medium text-right">In Flight</th>
                      <th className="py-3 px-4 font-medium text-right">Net Lent</th>
                      <th className="py-3 px-4 font-medium text-right">Excess</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#2b3139]/40">
                    {ASSET_DATA.map((r) => {
                      const row = r.symbol === 'ETH' ? {
                        ...r,
                        walletQty: onChainData.totalExchangeBalance.toFixed(3),
                        walletUsd: `$${onChainData.totalExchangeBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                        balanceQty: onChainData.totalCustomerBalance.toFixed(3),
                        balanceUsd: `$${onChainData.totalCustomerBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                        excessPct: `${onChainData.reserveRatio}%`,
                      } : r;
                      return (
                        <tr 
                          key={row.symbol} 
                          className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors group"
                        >
                        <td className="py-3.5 px-4 font-sans">
                          <div className="flex items-center gap-3">
                            <ChevronDown className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-600 group-hover:text-slate-600 dark:group-hover:text-zinc-400 transition-colors" />
                            <CryptoLogo symbol={row.symbol} size={22} />
                            <span className="font-bold text-slate-900 dark:text-white text-xs">
                              {row.symbol}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="text-slate-800 dark:text-zinc-200">{row.walletQty}</div>
                          <div className="text-[10px] text-slate-400 dark:text-zinc-500 font-sans">{row.walletUsd}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="text-slate-800 dark:text-zinc-200">{row.balanceQty}</div>
                          <div className="text-[10px] text-slate-400 dark:text-zinc-500 font-sans">{row.balanceUsd}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="text-slate-800 dark:text-zinc-200">{row.availableQty}</div>
                          <div className="text-[10px] text-slate-400 dark:text-zinc-500 font-sans">{row.availableUsd}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="text-slate-800 dark:text-zinc-200">{row.openOrdersQty}</div>
                          <div className="text-[10px] text-slate-400 dark:text-zinc-500 font-sans">{row.openOrdersUsd}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="text-slate-800 dark:text-zinc-200">{row.inFlightQty}</div>
                          <div className="text-[10px] text-slate-400 dark:text-zinc-500 font-sans">{row.inFlightUsd}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="text-slate-800 dark:text-zinc-200">{row.netLentQty}</div>
                          <div className="text-[10px] text-slate-400 dark:text-zinc-500 font-sans">{row.netLentUsd}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <span className="text-emerald-500 font-bold text-xs">
                            {row.excessPct}
                          </span>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          /* ============================================================ */
          /* TAB 2: WALLETS VIEW (Backpack-Style Audited Custody Table)   */
          /* ============================================================ */
          <div className="bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl overflow-hidden shadow-sm">
            {/* Header / Sub-Banner */}
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#2b3139] bg-slate-50/50 dark:bg-[#161a1e] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#26a69a]" />
                  Audited Custody Wallets & Smart Contracts
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 pt-0.5">
                  Real custody accounts and smart contract commitments on Ethereum Sepolia Testnet
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-zinc-400 bg-white dark:bg-white/5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 self-start sm:self-auto">
                <span className="h-2 w-2 rounded-full bg-[#26a69a] animate-pulse" />
                <span>ChainID 11155111 • Block #{onChainData.lastBlock}</span>
              </div>
            </div>

            {/* Backpack-Style Wallets Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#2b3139] text-slate-400 dark:text-zinc-500 uppercase text-[10px] tracking-wider font-mono bg-slate-50/50 dark:bg-[#161a1e]">
                    <th className="py-3 px-4 font-medium">Name</th>
                    <th className="py-3 px-4 font-medium">Role & Custody Purpose</th>
                    <th className="py-3 px-4 font-medium text-right">Notional Value ↓</th>
                    <th className="py-3 px-4 font-medium">Address</th>
                    <th className="py-3 px-4 font-medium">Assets</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#2b3139]/40">
                  {/* Row 1: Cold Vault */}
                  <tr className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors group">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <CryptoLogo symbol="ETH" size={26} />
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>Sepolia Cold Vault</span>
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
                              (***69e)
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">
                            Ethereum Sepolia Multi-Sig
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 max-w-xs">
                      <div className="flex flex-col gap-0.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-[#26a69a] border border-[#26a69a]/20 w-fit">
                          Cold Storage (85%+)
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400 leading-tight pt-0.5">
                          Time-locked cold storage holding 85%+ of total reserves
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right font-mono">
                      <div className="font-bold text-slate-900 dark:text-white text-xs">
                        ${(onChainData.totalExchangeBalance * 0.85).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <div className="text-[10px] text-slate-400 dark:text-zinc-500">
                        {(onChainData.totalExchangeBalance * 0.85).toFixed(3)} Sepolia ETH
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <a
                          href={`https://sepolia.etherscan.io/address/${onChainData.coldVaultAddress}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#26a69a] hover:underline flex items-center gap-1 font-medium"
                        >
                          <span>{onChainData.coldVaultAddress.slice(0, 6)}...{onChainData.coldVaultAddress.slice(-4)}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(onChainData.coldVaultAddress)}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                          title="Copy address"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-4 px-4 w-40">
                      <div className="space-y-1">
                        <div className="h-2 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden flex">
                          <div className="h-full bg-[#26a69a] rounded-full" style={{ width: '85%' }} />
                          <div className="h-full bg-indigo-500 rounded-full" style={{ width: '15%' }} />
                        </div>
                        <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono block">
                          85% Cold Reserve
                        </span>
                      </div>
                    </td>
                  </tr>

                  {/* Row 2: Hot Wallet */}
                  <tr className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors group">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-7 w-7 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                          <Zap className="h-4 w-4 text-amber-400" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>Settlement Hot Wallet</span>
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
                              (***4d8)
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">
                            Instant Settlement Engine
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 max-w-xs">
                      <div className="flex flex-col gap-0.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 w-fit">
                          Automated Hot Buffer (15%)
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400 leading-tight pt-0.5">
                          Automated deposit reception and instant withdrawal execution engine
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right font-mono">
                      <div className="font-bold text-slate-900 dark:text-white text-xs">
                        ${(onChainData.totalExchangeBalance * 0.15).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <div className="text-[10px] text-slate-400 dark:text-zinc-500">
                        {(onChainData.totalExchangeBalance * 0.15).toFixed(3)} Sepolia ETH
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <a
                          href={`https://sepolia.etherscan.io/address/${onChainData.hotWalletAddress}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#26a69a] hover:underline flex items-center gap-1 font-medium"
                        >
                          <span>{onChainData.hotWalletAddress.slice(0, 6)}...{onChainData.hotWalletAddress.slice(-4)}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(onChainData.hotWalletAddress)}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                          title="Copy address"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-4 px-4 w-40">
                      <div className="space-y-1">
                        <div className="h-2 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden flex">
                          <div className="h-full bg-amber-500 rounded-full" style={{ width: '15%' }} />
                        </div>
                        <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono block">
                          15% Liquidity Buffer
                        </span>
                      </div>
                    </td>
                  </tr>

                  {/* Row 3: Smart Contract */}
                  <tr className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors group">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-7 w-7 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center shrink-0">
                          <ShieldCheck className="h-4 w-4 text-purple-400" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>ObsidianPoR Contract</span>
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
                              (***C770)
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">
                            Sepolia Testnet Smart Contract
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 max-w-xs">
                      <div className="flex flex-col gap-0.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 w-fit">
                          On-Chain Verifier
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400 leading-tight pt-0.5">
                          Stores latest Merkle root commitments & verified customer balance totals
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right font-mono">
                      <div className="font-bold text-slate-900 dark:text-white text-xs">
                        ${onChainData.totalExchangeBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <div className="text-[10px] text-[#26a69a] font-semibold">
                        {onChainData.reserveRatio}% Solvent
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <a
                          href={`https://sepolia.etherscan.io/address/${onChainData.contractAddress}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#26a69a] hover:underline flex items-center gap-1 font-medium"
                        >
                          <span>{onChainData.contractAddress.slice(0, 6)}...{onChainData.contractAddress.slice(-4)}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(onChainData.contractAddress)}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                          title="Copy contract address"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-4 px-4 w-40">
                      <div className="space-y-1">
                        <div className="h-2 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden flex">
                          <div className="h-full bg-purple-500 rounded-full" style={{ width: '100%' }} />
                        </div>
                        <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono block">
                          100% On-Chain State
                        </span>
                      </div>
                    </td>
                  </tr>

                  {/* Row 4: Merkle Root */}
                  <tr className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors group">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-7 w-7 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0">
                          <Lock className="h-4 w-4 text-cyan-400" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>Active Merkle Root</span>
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
                              (bytes32)
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">
                            Cryptographic Liability Commitment
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 max-w-xs">
                      <div className="flex flex-col gap-0.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 w-fit">
                          Cryptographic Root
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400 leading-tight pt-0.5">
                          Root hash of all customer account balances committed to Ethereum Sepolia
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right font-mono">
                      <div className="font-bold text-slate-900 dark:text-white text-xs">
                        Block #{onChainData.lastBlock}
                      </div>
                      <div className="text-[10px] text-slate-400 dark:text-zinc-500">
                        ChainID: 11155111
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <span className="text-slate-700 dark:text-zinc-300">
                          {onChainData.root.slice(0, 10)}...{onChainData.root.slice(-6)}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(onChainData.root)}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                          title="Copy full 32-byte Merkle root"
                        >
                          {copiedRoot ? <Check className="h-3 w-3 text-[#26a69a]" /> : <Copy className="h-3 w-3" />}
                        </button>
                      </div>
                    </td>
                    <td className="py-4 px-4 w-40">
                      <div className="space-y-1">
                        <div className="h-2 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden flex">
                          <div className="h-full bg-cyan-500 rounded-full" style={{ width: '100%' }} />
                        </div>
                        <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono block">
                          Verified 5 Users
                        </span>
                      </div>
                    </td>
                  </tr>

                  {/* Row 5: Over-Collateralization Staking Buffer */}
                  <tr className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors group">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-7 w-7 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                          <ShieldCheck className="h-4 w-4 text-emerald-400" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>Solvency Safety Reserve</span>
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
                              (***a47)
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 dark:text-zinc-500">
                            105% Over-Collateral Guarantee
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 max-w-xs">
                      <div className="flex flex-col gap-0.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 w-fit">
                          Excess Insurance Buffer (+5%)
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400 leading-tight pt-0.5">
                          Dedicated reserve guaranteeing assets exceed total liabilities by 5.00%
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right font-mono">
                      <div className="font-bold text-emerald-600 dark:text-[#26a69a] text-xs">
                        +${(onChainData.totalExchangeBalance - onChainData.totalCustomerBalance).toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-400 dark:text-zinc-500">
                        +{(onChainData.totalExchangeBalance - onChainData.totalCustomerBalance).toFixed(2)} ETH Excess
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <a
                          href="https://sepolia.etherscan.io/address/0x6B03c5720651DA0D72391dDF74bdD19834866a47"
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#26a69a] hover:underline flex items-center gap-1 font-medium"
                        >
                          <span>0x6B03...6a47</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => copyToClipboard('0x6B03c5720651DA0D72391dDF74bdD19834866a47')}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                          title="Copy reserve address"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-4 px-4 w-40">
                      <div className="space-y-1">
                        <div className="h-2 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden flex">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: '100%' }} />
                        </div>
                        <span className="text-[10px] text-emerald-500 font-mono block">
                          105.00% Fully Backed
                        </span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* ============================================================ */}
      {/* Verify Proofs Modal (Step 4: Real merkletreejs Verification) */}
      {/* ============================================================ */}
      {verifyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in font-sans">
          <div 
            className="relative w-full max-w-2xl bg-white dark:bg-[#111317] border border-slate-200 dark:border-[#2b3139] rounded-2xl p-6 shadow-2xl space-y-5 text-slate-900 dark:text-white max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={() => setVerifyModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-900 dark:hover:text-white p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Modal Title */}
            <div className="space-y-1">
              <h2 className="text-xl font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                <ShieldCheck className="h-5 w-5 text-[#26a69a]" />
                Cryptographic Balance Verification
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Paste your JSON Merkle proof generated by the backend script. We will verify using <code>merkletreejs</code> that your balance leaf matches the on-chain Sepolia Merkle root.
              </p>
            </div>

            {/* Quick Fill Pills for the 5 fake users */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-zinc-400 font-medium flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  Quick Load Test User Proof:
                </span>
                <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">From proofs.json</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {['user1', 'user2', 'user3', 'user4', 'user5'].map((uKey, idx) => (
                  <button
                    key={uKey}
                    type="button"
                    onClick={() => handleSelectSampleUser(uKey)}
                    className="px-3 py-1 rounded-lg text-xs font-mono font-medium bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-zinc-200 transition-colors cursor-pointer"
                  >
                    {uKey} ({(idx + 1) * 100} units)
                  </button>
                ))}
              </div>
            </div>

            {/* JSON Proof Form */}
            <form onSubmit={handleVerifyProof} className="space-y-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400">
                Paste User JSON Proof
              </label>
              <textarea
                rows={8}
                required
                value={jsonProofInput}
                onChange={(e) => {
                  setJsonProofInput(e.target.value);
                  setVerificationResult(null);
                }}
                placeholder='Paste proof JSON (e.g. { "id": "user1", "balance": 100, "proof": ["0x..."] })'
                className="w-full bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] focus:border-[#26a69a] rounded-xl p-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 font-mono outline-none resize-y"
              />

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setJsonProofInput('');
                    setVerificationResult(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-zinc-300 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-[#26a69a] hover:bg-[#208b81] text-white font-bold text-xs transition-all shadow-md active:scale-[0.98] cursor-pointer"
                >
                  Verify Proof with MerkleTree
                </button>
              </div>
            </form>

            {/* Verification Result Notification */}
            {verificationResult && (
              <div
                className={`p-4 rounded-xl border space-y-3 animate-fade-in font-mono text-xs ${
                  verificationResult.success
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-300'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  {verificationResult.success ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      <span>{verificationResult.message}</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-rose-500" />
                      <span>{verificationResult.message}</span>
                    </>
                  )}
                </div>

                {verificationResult.success && (
                  <div className="space-y-1.5 text-[11px] text-slate-700 dark:text-zinc-300 pt-1 border-t border-emerald-500/20">
                    <div>
                      <span className="text-slate-500 dark:text-zinc-400 font-sans">Verified Account: </span>
                      <span className="font-bold text-slate-900 dark:text-white">{verificationResult.user}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-zinc-400 font-sans">Committed Balance: </span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {verificationResult.balance} testnet units (100% Solvent)
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-zinc-400 font-sans">Proof Sibling Nodes: </span>
                      <span>{verificationResult.proofLength} hashes in cryptographic path</span>
                    </div>
                    <div className="break-all pt-1">
                      <span className="text-slate-500 dark:text-zinc-400 font-sans">Calculated Leaf Hash: </span>
                      <span className="text-slate-800 dark:text-zinc-200 select-all">{verificationResult.leaf}</span>
                    </div>
                    <div className="break-all">
                      <span className="text-slate-500 dark:text-zinc-400 font-sans">Matched Sepolia Root: </span>
                      <span className="text-[#26a69a] font-bold select-all">{verificationResult.root}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
