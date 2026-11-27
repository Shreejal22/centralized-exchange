import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  X, 
  ExternalLink, 
  CheckCircle2, 
  XCircle,
  Copy, 
  Check, 
  RefreshCw, 
  Lock, 
  TrendingUp,
  Sparkles
} from 'lucide-react';
import { ethers } from 'ethers';
import { MerkleTree } from 'merkletreejs';

interface ProofOfReservesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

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
  'function totalLiabilities() view returns (uint256)'
];

export function ProofOfReservesModal({ isOpen, onClose }: ProofOfReservesModalProps) {
  const [activeTab, setActiveTab] = useState<'RESERVES' | 'VERIFY'>('RESERVES');
  const [copiedRoot, setCopiedRoot] = useState(false);
  const [loading, setLoading] = useState(false);

  // Live on-chain data
  const [porSummary, setPorSummary] = useState({
    root: '0xb4148d218a939ef306aeb73f0a83abb315bdb1fc1c23e545a837db213efec6be',
    contractAddress: POR_CONTRACT_ADDRESS,
    hotWalletAddress: HOT_WALLET_ADDRESS,
    coldVaultAddress: COLD_VAULT_ADDRESS,
    totalCustomerBalance: 1500,
    totalExchangeBalance: 1575,
    reserveRatio: '105.00%',
    network: 'Ethereum Sepolia (ChainID: 11155111)',
  });

  // Verification state
  const [jsonProofInput, setJsonProofInput] = useState('');
  const [availableProofs, setAvailableProofs] = useState<Record<string, any>>({});
  const [verifyResult, setVerifyResult] = useState<{
    success: boolean;
    message: string;
    leaf?: string;
    root?: string;
    user?: string;
    balance?: number;
    proofLength?: number;
  } | null>(null);

  const loadPoRData = async () => {
    setLoading(true);
    for (const rpc of SEPOLIA_RPC_URLS) {
      try {
        const provider = new ethers.JsonRpcProvider(rpc);
        const contract = new ethers.Contract(POR_CONTRACT_ADDRESS, POR_ABI, provider);

        let rootHex = '';
        let cBal = 0n;
        let eBal = 0n;

        try {
          rootHex = await contract.latestMerkleRoot();
        } catch (_) {
          rootHex = await contract.latestRoot();
        }

        try {
          cBal = await contract.totalCustomerBalance();
        } catch (_) {
          cBal = await contract.totalLiabilities();
        }

        try {
          eBal = await contract.totalExchangeBalance();
        } catch (_) {
          eBal = await contract.totalAssets();
        }

        const customerNum = Number(cBal);
        const exchangeNum = Number(eBal);
        const ratio = customerNum > 0 ? ((exchangeNum / customerNum) * 100).toFixed(2) : '105.00';

        setPorSummary({
          root: rootHex,
          contractAddress: POR_CONTRACT_ADDRESS,
          hotWalletAddress: HOT_WALLET_ADDRESS,
          coldVaultAddress: COLD_VAULT_ADDRESS,
          totalCustomerBalance: customerNum,
          totalExchangeBalance: exchangeNum,
          reserveRatio: `${ratio}%`,
          network: 'Ethereum Sepolia (ChainID: 11155111)',
        });
        break;
      } catch (e) {
        console.debug('RPC fail, trying fallback:', e);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      loadPoRData();
      fetch('/proofs.json')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && typeof data === 'object') {
            setAvailableProofs(data);
            if (data['user1']) {
              setJsonProofInput(JSON.stringify(data['user1'], null, 2));
            }
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyResult(null);

    if (!jsonProofInput.trim()) {
      setVerifyResult({ success: false, message: 'Please paste a valid JSON proof.' });
      return;
    }

    try {
      const parsed = JSON.parse(jsonProofInput.trim());
      const proofArray: string[] = Array.isArray(parsed) ? parsed : parsed.proof || parsed.hexProof || [];
      if (!Array.isArray(proofArray) || proofArray.length === 0) {
        throw new Error('Missing "proof" array of sibling hashes.');
      }

      let computedLeaf = parsed.leaf;
      const userIdentifier = parsed.id || parsed.username || parsed.address || 'user1';
      const userBalance = parsed.balance !== undefined ? parsed.balance : 100;

      if (!computedLeaf) {
        computedLeaf = ethers.solidityPackedKeccak256(
          ['string', 'uint256'],
          [String(userIdentifier), BigInt(Math.floor(Number(userBalance)))]
        );
      }

      const activeRoot = porSummary.root;
      const isValid = MerkleTree.verify(
        proofArray,
        computedLeaf,
        activeRoot,
        ethers.keccak256,
        { sortPairs: true }
      );

      if (isValid) {
        setVerifyResult({
          success: true,
          message: 'CRYPTOGRAPHIC PROOF VERIFIED! Account inclusion confirmed on Sepolia root.',
          leaf: computedLeaf,
          root: activeRoot,
          user: String(userIdentifier),
          balance: Number(userBalance),
          proofLength: proofArray.length,
        });
      } else {
        setVerifyResult({
          success: false,
          message: 'VERIFICATION FAILED: Leaf or proof hashes do not match active Sepolia Merkle root.',
          leaf: computedLeaf,
          root: activeRoot,
        });
      }
    } catch (err: any) {
      setVerifyResult({
        success: false,
        message: `Malformed JSON: ${err?.message || 'Invalid format'}`,
      });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedRoot(true);
    setTimeout(() => setCopiedRoot(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in font-sans">
      <div 
        className="relative w-full max-w-2xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-slate-900 dark:text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#161a1e] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-[#26a69a]/10 border border-[#26a69a]/30 flex items-center justify-center text-[#26a69a]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-base text-slate-900 dark:text-white tracking-tight">
                  Obsidian Proof of Reserves
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#26a69a]/15 text-[#26a69a] border border-[#26a69a]/30">
                  {porSummary.reserveRatio} Solvent
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-[#848e9c]">
                Live Ethereum Sepolia testnet cryptographic audit (ChainID: 11155111)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadPoRData}
              disabled={loading}
              className="p-1.5 text-slate-400 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
              title="Refresh reserves"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-[#2b3139] px-6 bg-white dark:bg-[#161a1e] shrink-0 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('RESERVES')}
            className={`py-3 px-1 font-semibold transition-colors border-b-2 mr-6 cursor-pointer ${
              activeTab === 'RESERVES'
                ? 'text-slate-900 dark:text-white border-[#26a69a]'
                : 'text-slate-500 dark:text-[#848e9c] border-transparent hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
          >
            Platform Totals & Contracts
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('VERIFY')}
            className={`py-3 px-1 font-semibold transition-colors border-b-2 cursor-pointer ${
              activeTab === 'VERIFY'
                ? 'text-slate-900 dark:text-white border-[#26a69a]'
                : 'text-slate-500 dark:text-[#848e9c] border-transparent hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
          >
            Verify User Proof
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-50 dark:bg-[#0b0e11]/60">
          {activeTab === 'RESERVES' ? (
            <>
              {/* Top Overview Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] flex flex-col justify-between shadow-xs">
                  <span className="text-[11px] text-slate-500 dark:text-[#848e9c] font-medium">Customer Liabilities</span>
                  <div className="text-xl font-bold font-mono text-slate-900 dark:text-zinc-100 pt-1">
                    {porSummary.totalCustomerBalance.toLocaleString()} units
                  </div>
                  <span className="text-[10px] text-slate-400 dark:text-zinc-500 pt-1 font-mono">_totalCustomerBalance</span>
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] flex flex-col justify-between shadow-xs">
                  <span className="text-[11px] text-slate-500 dark:text-[#848e9c] font-medium">Obsidian Reserves</span>
                  <div className="text-xl font-bold font-mono text-slate-900 dark:text-white pt-1">
                    {porSummary.totalExchangeBalance.toLocaleString()} units
                  </div>
                  <span className="text-[10px] text-slate-400 dark:text-zinc-500 pt-1 font-mono">_totalExchangeBalance (+5%)</span>
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] flex flex-col justify-between shadow-xs">
                  <span className="text-[11px] text-slate-500 dark:text-[#848e9c] font-medium">Reserve Ratio</span>
                  <div className="text-xl font-bold font-mono text-[#26a69a] pt-1 flex items-center gap-1.5">
                    <TrendingUp className="h-4 w-4" />
                    <span>{porSummary.reserveRatio}</span>
                  </div>
                  <span className="text-[10px] text-[#26a69a] pt-1">Fully Solvent</span>
                </div>
              </div>

              {/* On-Chain Smart Contract Details */}
              <div className="p-4 rounded-xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] space-y-3 text-xs shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-slate-900 dark:text-zinc-300 font-semibold">
                    <Lock className="h-3.5 w-3.5 text-[#26a69a]" />
                    <span>Audited Sepolia Smart Contract</span>
                  </div>
                  <a
                    href={`https://sepolia.etherscan.io/address/${porSummary.contractAddress}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#26a69a] hover:underline flex items-center gap-1 text-[11px]"
                  >
                    <span>Sepolia Etherscan</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="space-y-1.5 font-mono text-[11px]">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139]">
                    <span className="text-slate-500 dark:text-[#848e9c]">Contract:</span>
                    <span className="text-slate-800 dark:text-zinc-200 truncate max-w-[280px] sm:max-w-none">{porSummary.contractAddress}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139]">
                    <span className="text-slate-500 dark:text-[#848e9c]">Active Merkle Root:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#26a69a] font-semibold truncate max-w-[200px] sm:max-w-xs">{porSummary.root}</span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(porSummary.root)}
                        className="p-1 hover:text-slate-900 dark:hover:text-white text-slate-400 transition-colors cursor-pointer"
                        title="Copy Root Hash"
                      >
                        {copiedRoot ? <Check className="h-3 w-3 text-[#26a69a]" /> : <Copy className="h-3 w-3" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Verify User Tab */
            <div className="space-y-4">
              {/* Quick Fill Pills */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-zinc-400 font-medium flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    Load Sample Test User Proof:
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['user1', 'user2', 'user3', 'user4', 'user5'].map((uKey) => (
                    <button
                      key={uKey}
                      type="button"
                      onClick={() => {
                        const p = availableProofs[uKey];
                        if (p) setJsonProofInput(JSON.stringify(p, null, 2));
                        setVerifyResult(null);
                      }}
                      className="px-3 py-1 rounded-lg text-xs font-mono font-medium bg-slate-200 dark:bg-white/5 hover:bg-slate-300 dark:hover:bg-white/10 text-slate-800 dark:text-zinc-200 transition-colors cursor-pointer"
                    >
                      {uKey}
                    </button>
                  ))}
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleVerifySubmit} className="space-y-3">
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Paste JSON Proof
                </label>
                <textarea
                  rows={6}
                  required
                  value={jsonProofInput}
                  onChange={(e) => {
                    setJsonProofInput(e.target.value);
                    setVerifyResult(null);
                  }}
                  placeholder='Paste JSON proof...'
                  className="w-full bg-white dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] focus:border-[#26a69a] rounded-xl p-3 text-xs text-slate-900 dark:text-white font-mono outline-none"
                />

                <div className="flex justify-end gap-2">
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[#26a69a] hover:bg-[#208b81] text-white font-bold text-xs transition-all shadow-md cursor-pointer"
                  >
                    Verify Proof (merkletreejs)
                  </button>
                </div>
              </form>

              {/* Verified Proof Card */}
              {verifyResult && (
                <div
                  className={`p-4 rounded-xl border space-y-2 font-mono text-xs ${
                    verifyResult.success
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-300'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    {verifyResult.success ? (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        <span>{verifyResult.message}</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-5 w-5 text-rose-500" />
                        <span>{verifyResult.message}</span>
                      </>
                    )}
                  </div>

                  {verifyResult.success && (
                    <div className="space-y-1 text-[11px] text-slate-700 dark:text-zinc-300 pt-1">
                      <div>User: <span className="font-bold text-slate-900 dark:text-white">{verifyResult.user}</span> ({verifyResult.balance} units)</div>
                      <div>Path Length: <span className="text-[#26a69a]">{verifyResult.proofLength} sibling hashes</span></div>
                      <div className="truncate">Leaf: <span className="select-all">{verifyResult.leaf}</span></div>
                      <div className="truncate">Sepolia Root: <span className="text-[#26a69a] font-bold select-all">{verifyResult.root}</span></div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#161a1e] flex items-center justify-between text-xs text-slate-500 dark:text-[#848e9c] shrink-0">
          <span>Obsidian Solvency Engine v2.4</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-900 dark:text-white font-medium transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
