import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';
import SpotlightCard from '@/components/SpotlightCard';
import { ArrowUpRight, TrendingUp, Shield, Clock, Flame } from 'lucide-react';
import { useLiveMarkets } from '@/api/liveMarkets';
import { CryptoLogo } from '@/components/common/CryptoLogo';

export function FuturesPage() {
  const { markets } = useLiveMarkets(15000);

  // Interactive Quick Trade state
  const [selectedSymbol, setSelectedSymbol] = useState('BTC_USDT');
  const [side, setSide] = useState<'LONG' | 'SHORT'>('LONG');
  const [leverage, setLeverage] = useState(20);
  const [amount, setAmount] = useState('0.1');
  const [orderPlaced, setOrderPlaced] = useState(false);

  const currentMarket = markets.find((m) => m.symbol === selectedSymbol) || markets[0] || {
    symbol: 'BTC_USDT',
    perpDisplay: 'BTC-PERP',
    base: 'BTC',
    quote: 'USDT',
    price: 74420,
    change24h: 0.28,
    fundingRateFormatted: '+0.0100%',
    maxLeverage: 50,
  };

  const price = currentMarket.price;
  const numAmount = parseFloat(amount) || 0;
  const positionValue = numAmount * price;
  const requiredMargin = leverage > 0 ? positionValue / leverage : positionValue;
  // Estimated liquidation price
  const estLiqPrice =
    side === 'LONG'
      ? Math.max(0, price * (1 - 1 / leverage + 0.005))
      : price * (1 + 1 / leverage - 0.005);

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setOrderPlaced(true);
    setTimeout(() => setOrderPlaced(false), 3000);
  };

  const formatPrice = (p: number) => {
    if (p < 0.0001) return `$${p.toFixed(8)}`;
    if (p < 0.01) return `$${p.toFixed(6)}`;
    if (p < 1) return `$${p.toFixed(4)}`;
    return `$${p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="min-h-screen bg-[#f4f5f8] dark:bg-[#0b0e11] text-slate-800 dark:text-white flex flex-col font-sans transition-colors duration-200">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-8 flex flex-col gap-8">
        {/* Header Hero */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-200 dark:border-white/10 pb-6">
          <div>
            <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Crypto Perpetual Futures
            </h1>
            <p className="text-slate-500 dark:text-zinc-400 text-xs lg:text-sm mt-1 max-w-2xl leading-relaxed">
              Trade 20+ perpetual contracts with deep liquidity, continuous automated funding rate settlement, and sub-millisecond execution.
            </p>
          </div>

          <Link
            to={`/trade/${selectedSymbol}?type=futures`}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-semibold text-sm transition-all shadow-md cursor-pointer shrink-0"
          >
            Launch Pro Terminal <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Interactive Long / Short Quick Trade Terminal Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Quick Long / Short Trade Form */}
          <div className="lg:col-span-1 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl p-5 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#26a69a]" />
                <span className="font-bold text-sm text-slate-900 dark:text-white">Quick Futures Trade</span>
              </div>
              <span className="text-[11px] font-mono text-[#26a69a] bg-[#26a69a]/10 px-2 py-0.5 rounded border border-[#26a69a]/20">
                Funding: {currentMarket.fundingRateFormatted}
              </span>
            </div>

            {/* Pair Selector */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-zinc-400 mb-1">
                Perpetual Contract
              </label>
              <div className="flex items-center gap-2 bg-slate-100 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] rounded-xl px-2.5 py-1.5">
                <CryptoLogo symbol={selectedSymbol} size={22} />
                <select
                  value={selectedSymbol}
                  onChange={(e) => setSelectedSymbol(e.target.value)}
                  className="flex-1 bg-transparent text-xs font-mono text-slate-900 dark:text-white outline-none cursor-pointer"
                >
                  {markets.map((m) => (
                    <option key={m.symbol} value={m.symbol} className="bg-white dark:bg-[#161a1e] text-slate-900 dark:text-white">
                      {m.perpDisplay} ({m.name}) — {formatPrice(m.price)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Long vs Short Toggle Tabs */}
            <div className="flex rounded-xl overflow-hidden border border-slate-200 dark:border-[#2b3139] p-1 bg-slate-100 dark:bg-[#0b0e11]">
              <button
                type="button"
                onClick={() => setSide('LONG')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  side === 'LONG'
                    ? 'bg-[#26a69a] text-white shadow-sm'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Open Long
              </button>
              <button
                type="button"
                onClick={() => setSide('SHORT')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  side === 'SHORT'
                    ? 'bg-[#ef5350] text-white shadow-sm'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Open Short
              </button>
            </div>

            {/* Leverage Selector */}
            <div>
              <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400 mb-1">
                <span>Leverage</span>
                <span className="font-mono text-slate-900 dark:text-white font-bold">{leverage}x</span>
              </div>
              <div className="flex gap-1.5">
                {[5, 10, 20, 50].map((lev) => (
                  <button
                    key={lev}
                    type="button"
                    onClick={() => setLeverage(lev)}
                    className={`flex-1 py-1.5 text-xs font-mono font-semibold rounded-lg border transition-colors cursor-pointer ${
                      leverage === lev
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-black border-transparent'
                        : 'border-slate-200 dark:border-[#2b3139] text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/5'
                    }`}
                  >
                    {lev}x
                  </button>
                ))}
              </div>
            </div>

            {/* Amount Input */}
            <form onSubmit={handlePlaceOrder} className="flex flex-col gap-3">
              <div>
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400 mb-1">
                  <span>Order Size</span>
                  <span className="font-mono">{currentMarket.base}</span>
                </div>
                <div className="bg-slate-100 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] focus-within:border-[#26a69a] rounded-xl px-3 py-2 flex items-center">
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    step="0.001"
                    min="0.0001"
                    placeholder="0.1"
                    className="w-full bg-transparent text-sm font-mono text-slate-900 dark:text-white outline-none"
                  />
                  <span className="text-xs font-mono text-slate-400 dark:text-zinc-500 ml-2">
                    {currentMarket.base}
                  </span>
                </div>
              </div>

              {/* Order Calculations Breakdown */}
              <div className="bg-slate-50 dark:bg-[#0b0e11]/60 rounded-xl p-3 border border-slate-200 dark:border-[#2b3139] space-y-1.5 text-[11px] font-mono">
                <div className="flex justify-between text-slate-500 dark:text-zinc-400">
                  <span>Entry Index Price</span>
                  <span className="text-slate-900 dark:text-white font-medium">{formatPrice(price)}</span>
                </div>
                <div className="flex justify-between text-slate-500 dark:text-zinc-400">
                  <span>Position Value</span>
                  <span className="text-slate-900 dark:text-white font-medium">
                    ${positionValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500 dark:text-zinc-400">
                  <span>Required Margin</span>
                  <span className="text-slate-900 dark:text-white font-semibold">
                    ${requiredMargin.toFixed(2)} USDT
                  </span>
                </div>
                <div className="flex justify-between text-slate-500 dark:text-zinc-400">
                  <span>Est. Liquidation Price</span>
                  <span className="text-[#ef5350] font-semibold">{formatPrice(estLiqPrice)}</span>
                </div>
              </div>

              {orderPlaced && (
                <div className="text-center text-xs text-emerald-500 font-semibold bg-emerald-500/10 py-2 rounded-lg border border-emerald-500/20">
                  ✓ Simulated {side} Order Placed Successfully!
                </div>
              )}

              <button
                type="submit"
                className={`w-full py-3 rounded-xl text-xs font-bold transition-all shadow-md active:scale-[0.99] cursor-pointer text-white ${
                  side === 'LONG'
                    ? 'bg-[#26a69a] hover:bg-[#208b81] shadow-[#26a69a]/20'
                    : 'bg-[#ef5350] hover:bg-[#d44845] shadow-[#ef5350]/20'
                }`}
              >
                {side === 'LONG' ? `Open Long ${currentMarket.base}` : `Open Short ${currentMarket.base}`} ({leverage}x)
              </button>
            </form>
          </div>

          {/* Right 2 Columns: Feature Highlights & Key Contract Specs */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <SpotlightCard
                spotlightColor="rgba(255, 255, 255, 0.08)"
                className="p-5 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl flex flex-col gap-2 shadow-xs"
              >
                <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-[#26a69a] mb-1">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Up to 50x Leverage</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Cross and isolated margin modes with sub-millisecond risk checks and auto-liquidation protection.
                </p>
              </SpotlightCard>

              <SpotlightCard
                spotlightColor="rgba(255, 255, 255, 0.08)"
                className="p-5 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl flex flex-col gap-2 shadow-xs"
              >
                <div className="h-9 w-9 rounded-xl bg-[#26a69a]/10 border border-[#26a69a]/20 text-[#26a69a] flex items-center justify-center mb-1">
                  <Clock className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Dynamic Funding Rates</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Hourly and 8-hour funding rate mechanism pegs perp prices tightly to global spot benchmarks.
                </p>
              </SpotlightCard>

              <SpotlightCard
                spotlightColor="rgba(255, 255, 255, 0.08)"
                className="p-5 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl flex flex-col gap-2 shadow-xs"
              >
                <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200 flex items-center justify-center mb-1">
                  <Shield className="h-4 w-4 text-[#26a69a]" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Solvency Backstop</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Dedicated multi-million dollar on-chain reserve fund to prevent auto-deleveraging cascades.
                </p>
              </SpotlightCard>
            </div>

            {/* Quick Stats Banner */}
            <div className="p-4 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
              <div>
                <span className="text-slate-400 dark:text-zinc-500 block text-[10px]">24H PERP VOLUME</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">$14.28B</span>
              </div>
              <div>
                <span className="text-slate-400 dark:text-zinc-500 block text-[10px]">OPEN INTEREST</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">$3.82B</span>
              </div>
              <div>
                <span className="text-slate-400 dark:text-zinc-500 block text-[10px]">INSURANCE VAULT</span>
                <span className="text-sm font-bold text-[#26a69a]">$120.4M</span>
              </div>
              <div>
                <span className="text-slate-400 dark:text-zinc-500 block text-[10px]">AVG SPREAD</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">&lt; 0.01%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Contract Specifications Table (All 20 pairs) */}
        <div className="bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl p-6 flex flex-col gap-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                Active Perpetual Contracts ({markets.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Real global pricing data from Binance with simulated automated funding rates.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-200 dark:border-white/10">
                <tr>
                  <th className="pb-3 font-normal">Contract</th>
                  <th className="pb-3 font-normal text-right">Index Price</th>
                  <th className="pb-3 font-normal text-right">24h Change</th>
                  <th className="pb-3 font-normal text-right hidden sm:table-cell">24h Volume</th>
                  <th className="pb-3 font-normal text-center">Max Leverage</th>
                  <th className="pb-3 font-normal text-right">Funding Rate / 8h</th>
                  <th className="pb-3 text-right font-normal">Quick Trade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {markets.map((item) => {
                  const isPos = item.change24h >= 0;
                  return (
                    <tr key={item.symbol} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 text-slate-900 dark:text-white font-bold">
                        <div className="flex items-center gap-2.5">
                          <CryptoLogo symbol={item.symbol} size={24} />
                          <div>
                            <span className="font-bold text-slate-900 dark:text-white block text-xs">
                              {item.perpDisplay}
                            </span>
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-sans">
                              {item.name}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 text-right font-bold text-slate-900 dark:text-white text-xs">
                        {formatPrice(item.price)}
                      </td>
                      <td className="py-3.5 text-right">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-bold ${
                            isPos
                              ? 'text-emerald-500 dark:text-emerald-400 bg-emerald-500/10'
                              : 'text-rose-500 dark:text-rose-400 bg-rose-500/10'
                          }`}
                        >
                          {isPos ? '+' : ''}
                          {item.change24h.toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-3.5 text-right text-slate-600 dark:text-zinc-400 hidden sm:table-cell">
                        {item.volume}
                      </td>
                      <td className="py-3.5 text-center text-[#26a69a] font-bold">
                        {item.maxLeverage}x
                      </td>
                      <td className="py-3.5 text-right text-[#26a69a] font-semibold">
                        {item.fundingRateFormatted}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/trade/${item.symbol}?type=futures&side=long`}
                            className="px-2 py-1 rounded bg-[#26a69a]/15 hover:bg-[#26a69a]/25 text-[#26a69a] font-semibold text-[11px] transition-colors border border-[#26a69a]/30"
                          >
                            Long
                          </Link>
                          <Link
                            to={`/trade/${item.symbol}?type=futures&side=short`}
                            className="px-2 py-1 rounded bg-[#ef5350]/15 hover:bg-[#ef5350]/25 text-[#ef5350] font-semibold text-[11px] transition-colors border border-[#ef5350]/30"
                          >
                            Short
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
