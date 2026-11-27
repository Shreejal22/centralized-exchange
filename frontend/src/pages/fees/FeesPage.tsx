import { useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import SpotlightCard from '@/components/SpotlightCard';
import { 
  Percent, 
  CheckCircle2, 
  ShieldCheck, 
  Layers, 
  Calculator, 
  ArrowDownLeft, 
  ArrowUpRight 
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CryptoLogo } from '@/components/common/CryptoLogo';

export function FeesPage() {
  const [activeMarket, setActiveMarket] = useState<'spot' | 'futures'>('spot');
  const [calcAmount, setCalcAmount] = useState('10000');
  const [calcTier, setCalcTier] = useState('VIP 0');

  const spotTiers = [
    { tier: 'VIP 0', volume: '< 50,000 USDT', maker: '0.10%', taker: '0.15%', makerNum: 0.0010, takerNum: 0.0015 },
    { tier: 'VIP 1', volume: '≥ 50,000 USDT', maker: '0.08%', taker: '0.13%', makerNum: 0.0008, takerNum: 0.0013 },
    { tier: 'VIP 2', volume: '≥ 250,000 USDT', maker: '0.06%', taker: '0.10%', makerNum: 0.0006, takerNum: 0.0010 },
    { tier: 'VIP 3', volume: '≥ 1,000,000 USDT', maker: '0.04%', taker: '0.08%', makerNum: 0.0004, takerNum: 0.0008 },
    { tier: 'VIP 4', volume: '≥ 5,000,000 USDT', maker: '0.02%', taker: '0.06%', makerNum: 0.0002, takerNum: 0.0006 },
    { tier: 'VIP 5', volume: '≥ 25,000,000 USDT', maker: '0.00%', taker: '0.04%', makerNum: 0.0000, takerNum: 0.0004 },
  ];

  const futuresTiers = [
    { tier: 'VIP 0', volume: '< 250,000 USDT', maker: '0.020%', taker: '0.050%', makerNum: 0.00020, takerNum: 0.00050 },
    { tier: 'VIP 1', volume: '≥ 250,000 USDT', maker: '0.015%', taker: '0.045%', makerNum: 0.00015, takerNum: 0.00045 },
    { tier: 'VIP 2', volume: '≥ 1,000,000 USDT', maker: '0.010%', taker: '0.040%', makerNum: 0.00010, takerNum: 0.00040 },
    { tier: 'VIP 3', volume: '≥ 5,000,000 USDT', maker: '0.005%', taker: '0.035%', makerNum: 0.00005, takerNum: 0.00035 },
    { tier: 'VIP 4', volume: '≥ 20,000,000 USDT', maker: '0.000%', taker: '0.030%', makerNum: 0.00000, takerNum: 0.00030 },
    { tier: 'VIP 5', volume: '≥ 100,000,000 USDT', maker: '-0.005%', taker: '0.025%', makerNum: -0.00005, takerNum: 0.00025 },
  ];

  const currentTiers = activeMarket === 'spot' ? spotTiers : futuresTiers;

  // Calculator calculations
  const selectedTierData = currentTiers.find((t) => t.tier === calcTier) || currentTiers[0];
  const numAmount = parseFloat(calcAmount) || 0;
  const estimatedMakerFee = numAmount * selectedTierData.makerNum;
  const estimatedTakerFee = numAmount * selectedTierData.takerNum;

  const withdrawalFees = [
    { asset: 'ETH (Sepolia)', symbol: 'Ξ', deposit: 'Free', fee: '0.0008 ETH', minWithdrawal: '0.005 ETH' },
    { asset: 'USDT', symbol: '₮', deposit: 'Free', fee: '1.00 USDT', minWithdrawal: '10.00 USDT' },
    { asset: 'SOL', symbol: '◎', deposit: 'Free', fee: '0.005 SOL', minWithdrawal: '0.05 SOL' },
    { asset: 'BTC', symbol: '₿', deposit: 'Free', fee: '0.0001 BTC', minWithdrawal: '0.001 BTC' },
  ];

  return (
    <div className="min-h-screen bg-[#f4f5f8] dark:bg-[#0b0e11] text-slate-800 dark:text-white flex flex-col font-sans transition-colors duration-400">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-10 md:py-16 flex flex-col gap-12">
        {/* Header Hero Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-200 dark:border-white/10 pb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-200/80 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-slate-700 dark:text-zinc-300 text-xs font-mono mb-3">
              <Percent className="h-3.5 w-3.5 text-[#26a69a]" />
              Transparent Pricing • Zero Hidden Spreads
            </div>
            <h1 className="text-3xl lg:text-5xl font-black tracking-tight text-slate-900 dark:text-white">
              Trading Fees &amp; VIP Schedule
            </h1>
            <p className="text-slate-600 dark:text-zinc-400 text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
              Obsidian features among the lowest maker and taker fees in crypto. Tiers automatically upgrade every 24 hours based on your rolling 30-day trading volume.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/trade/BTC_USDT"
              className="px-6 py-3 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-semibold text-sm transition-all shadow-md active:scale-[0.98] cursor-pointer"
            >
              Start Trading
            </Link>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <SpotlightCard
            spotlightColor="rgba(255, 255, 255, 0.08)"
            className="p-6 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] hover:border-[#26a69a]/40 rounded-2xl flex flex-col gap-2 transition-all shadow-xs"
          >
            <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200 flex items-center justify-center mb-1">
              <Layers className="h-5 w-5 text-[#26a69a]" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              0.00% Maker Tier Available
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              High-volume traders and market makers enjoy zero maker fees on Spot, and negative maker rebates on Perpetuals.
            </p>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(255, 255, 255, 0.08)"
            className="p-6 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] hover:border-[#26a69a]/40 rounded-2xl flex flex-col gap-2 transition-all shadow-xs"
          >
            <div className="h-10 w-10 rounded-xl bg-[#26a69a]/10 border border-[#26a69a]/20 text-[#26a69a] flex items-center justify-center mb-1">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              100% Free Crypto Deposits
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Deposit crypto or testnet ETH with zero deposit fees. Only standard on-chain network gas applies to withdrawals.
            </p>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(255, 255, 255, 0.08)"
            className="p-6 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] hover:border-[#26a69a]/40 rounded-2xl flex flex-col gap-2 transition-all shadow-xs"
          >
            <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200 flex items-center justify-center mb-1">
              <ShieldCheck className="h-5 w-5 text-[#26a69a]" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Proof of Reserves Verified
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              All client balances and exchange fee reserves are backed on-chain with verifiable Sepolia Merkle tree proofs.
            </p>
          </SpotlightCard>
        </div>

        {/* Spot vs Futures Toggle & VIP Tiers Table */}
        <div className="bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl p-6 sm:p-8 flex flex-col gap-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                VIP Tier Volume Schedule
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
                Maker orders add liquidity to the book. Taker orders fill existing resting orders.
              </p>
            </div>

            {/* Spot vs Futures Market Toggle */}
            <div className="flex rounded-xl p-1 bg-slate-100 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setActiveMarket('spot')}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeMarket === 'spot'
                    ? 'bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Spot Trading
              </button>
              <button
                type="button"
                onClick={() => setActiveMarket('futures')}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeMarket === 'futures'
                    ? 'bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Futures (Perpetuals)
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="text-[11px] text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#0b0e11]/40">
                <tr>
                  <th className="py-3 px-4 font-normal">Tier</th>
                  <th className="py-3 px-4 font-normal">30-Day Rolling Volume</th>
                  <th className="py-3 px-4 text-right font-normal">Maker Fee</th>
                  <th className="py-3 px-4 text-right font-normal">Taker Fee</th>
                  <th className="py-3 px-4 text-right font-normal hidden sm:table-cell">API Rate Limit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {currentTiers.map((t, idx) => (
                  <tr
                    key={t.tier}
                    className={`hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors ${
                      idx === 0 ? 'bg-[#26a69a]/5 dark:bg-[#26a69a]/10' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 font-bold font-sans text-slate-900 dark:text-white flex items-center gap-2">
                      <span>{t.tier}</span>
                      {idx === 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono font-bold">
                          CURRENT TIER
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300 font-mono">
                      {t.volume}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-[#26a69a]">
                      {t.maker}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-800 dark:text-zinc-200">
                      {t.taker}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-500 dark:text-zinc-400 hidden sm:table-cell font-sans">
                      {20 + idx * 15} req/sec
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Interactive Fee Estimator Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="lg:col-span-1 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-lg">
              <Calculator className="h-5 w-5 text-[#26a69a]" />
              <span>Fee Calculator</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Estimate your exact fee in USDT based on order size, side, and your current or target VIP tier.
            </p>

            <div className="flex flex-col gap-3 mt-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400 mb-1">
                  Order Notional Size (USDT)
                </label>
                <div className="bg-slate-100 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] rounded-xl px-3 py-2 flex items-center">
                  <span className="text-xs text-slate-400 font-mono mr-1.5">$</span>
                  <input
                    type="number"
                    value={calcAmount}
                    onChange={(e) => setCalcAmount(e.target.value)}
                    className="w-full bg-transparent text-sm font-mono text-slate-900 dark:text-white outline-none"
                    placeholder="10000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400 mb-1">
                  VIP Tier
                </label>
                <select
                  value={calcTier}
                  onChange={(e) => setCalcTier(e.target.value)}
                  className="w-full bg-slate-100 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] rounded-xl px-3 py-2 text-xs font-mono text-slate-900 dark:text-white outline-none cursor-pointer"
                >
                  {currentTiers.map((t) => (
                    <option key={t.tier} value={t.tier}>
                      {t.tier} ({activeMarket.toUpperCase()} — Maker {t.maker} / Taker {t.taker})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 my-auto">
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] flex flex-col justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block font-mono">
                  Maker Order Fee (Limit Post-Only)
                </span>
                <span className="text-3xl font-mono font-bold text-[#26a69a] mt-1 block">
                  ${estimatedMakerFee.toFixed(2)} USDT
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                Applies when your order rests on the order book without immediate match.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] flex flex-col justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block font-mono">
                  Taker Order Fee (Market Instant Fill)
                </span>
                <span className="text-3xl font-mono font-bold text-slate-900 dark:text-white mt-1 block">
                  ${estimatedTakerFee.toFixed(2)} USDT
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                Applies when your order immediately removes existing liquidity from the book.
              </p>
            </div>
          </div>
        </div>

        {/* Deposit and Withdrawal Fee Schedule */}
        <div className="bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl p-6 sm:p-8 flex flex-col gap-6 shadow-xs">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Deposits &amp; Withdrawals Schedule
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
              Obsidian charges $0.00 for deposits. Withdrawal fees dynamically mirror base blockchain gas costs.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="text-[11px] text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#0b0e11]/40">
                <tr>
                  <th className="py-3 px-4 font-normal">Asset</th>
                  <th className="py-3 px-4 font-normal">Deposit Fee</th>
                  <th className="py-3 px-4 text-right font-normal">Withdrawal Fee</th>
                  <th className="py-3 px-4 text-right font-normal">Min. Withdrawal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {withdrawalFees.map((w) => (
                  <tr key={w.asset} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4 font-bold font-sans text-slate-900 dark:text-white flex items-center gap-2.5">
                      <CryptoLogo symbol={w.asset} size={24} />
                      <span>{w.asset}</span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <ArrowDownLeft className="h-3.5 w-3.5" />
                      {w.deposit}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700 dark:text-zinc-300 font-bold">
                      {w.fee}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-500 dark:text-zinc-400">
                      {w.minWithdrawal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Trading CTA */}
        <div className="p-8 sm:p-12 rounded-3xl bg-slate-900 text-white dark:bg-[#161a1e] border border-slate-800 dark:border-[#2b3139] flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl mb-8">
          <div>
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ready to trade with industry-low fees?
            </h3>
            <p className="text-slate-400 text-sm mt-1 max-w-xl">
              Create an account or start trading instantly with our deep liquidity books and sub-millisecond execution.
            </p>
          </div>
          <Link
            to="/trade/BTC_USDT"
            className="px-8 py-3.5 rounded-full bg-white text-black hover:bg-zinc-200 font-semibold text-sm transition-all shadow-md active:scale-[0.98] cursor-pointer shrink-0 flex items-center gap-2"
          >
            Launch Terminal <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
    </div>
  );
}
