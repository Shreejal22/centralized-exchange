import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';
import SpotlightCard from '@/components/SpotlightCard';
import { ArrowUpRight, Star, Search, RefreshCw, TrendingUp } from 'lucide-react';
import { useLiveMarkets } from '@/api/liveMarkets';
import { PAIRS_ARRAY } from '@/config/pairs';
import { CryptoLogo } from '@/components/common/CryptoLogo';

export function MarketsPage() {
  const { markets, loading } = useLiveMarkets(15000); // Poll every 15s
  const [filter, setFilter] = useState<'ALL' | 'CRYPTO' | 'FUTURES'>('ALL');
  const [search, setSearch] = useState('');
  const [favorites, setFavorites] = useState<Set<string>>(new Set(['BTC_USDT', 'ETH_USDT']));

  const toggleFavorite = (symbol: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(symbol)) next.delete(symbol);
      else next.add(symbol);
      return next;
    });
  };

  // Merge config with live data
  const marketList = useMemo(() => {
    if (markets && markets.length > 0) {
      return markets;
    }
    // Fallback baseline from PAIRS_ARRAY
    return PAIRS_ARRAY.map((p) => ({
      symbol: p.id,
      base: p.base,
      quote: p.quote,
      display: p.display,
      name: p.name,
      perpDisplay: p.perpDisplay,
      maxLeverage: p.maxLeverage,
      icon: p.symbolIcon,
      price: p.defaultPrice,
      change24h: 1.25,
      high24h: p.defaultPrice * 1.03,
      low24h: p.defaultPrice * 0.97,
      rawVolume: 450000000,
      volume: '450.00M USDT',
      marketCap: p.defaultPrice * 19700000,
      marketCapFormatted: '$1.45T',
      fundingRate: 0.01,
      fundingRateFormatted: '+0.0100%',
      executable: p.executable,
    }));
  }, [markets]);

  // Featured top 3 cards
  const btcItem = marketList.find((m) => m.symbol === 'BTC_USDT') || marketList[0];
  const ethItem = marketList.find((m) => m.symbol === 'ETH_USDT') || marketList[1];
  const solItem = marketList.find((m) => m.symbol === 'SOL_USDT') || marketList[2];
  const featured = [btcItem, ethItem, solItem].filter(Boolean);

  const filtered = useMemo(() => {
    return marketList.filter((item) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesSymbol = item.symbol.toLowerCase().includes(q);
        const matchesDisplay = item.display.toLowerCase().includes(q);
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesPerp = item.perpDisplay.toLowerCase().includes(q);
        if (!matchesSymbol && !matchesDisplay && !matchesName && !matchesPerp) {
          return false;
        }
      }
      return true;
    });
  }, [marketList, search]);

  const formatPrice = (price: number) => {
    if (price < 0.0001) return `$${price.toFixed(8)}`;
    if (price < 0.01) return `$${price.toFixed(6)}`;
    if (price < 1) return `$${price.toFixed(4)}`;
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="min-h-screen bg-[#f4f5f8] dark:bg-[#0b0e11] text-slate-800 dark:text-white flex flex-col font-sans transition-colors duration-200">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-8 flex flex-col gap-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Markets Overview
            </h1>
            <p className="text-xs lg:text-sm text-slate-500 dark:text-zinc-400 mt-1">
              Live market quotes with 15s polling, 24h trading volumes, market capitalizations, and perpetual swap funding rates.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] focus-within:border-[#26a69a] rounded-xl px-3 py-2 text-xs text-slate-600 dark:text-zinc-400 shadow-xs transition-colors">
              <Search className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search symbol, coin name..."
                className="bg-transparent text-slate-900 dark:text-white outline-none w-44 lg:w-60 placeholder:text-slate-400 dark:placeholder:text-zinc-600 font-sans"
              />
            </div>
          </div>
        </div>

        {/* Top Movers Spotlight Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {featured.map((item) => {
            const isPos = item.change24h >= 0;
            return (
              <SpotlightCard
                key={item.symbol}
                spotlightColor="rgba(255, 255, 255, 0.08)"
                className="p-5 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] hover:border-[#26a69a]/40 rounded-2xl flex flex-col gap-3 transition-colors shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <CryptoLogo symbol={item.symbol} size={32} />
                    <div>
                      <span className="font-bold text-sm block text-slate-900 dark:text-white">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono">
                        {item.display}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                      isPos
                        ? 'text-emerald-500 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                        : 'text-rose-500 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20'
                    }`}
                  >
                    {isPos ? '+' : ''}
                    {item.change24h.toFixed(2)}%
                  </span>
                </div>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-xl font-mono font-bold text-slate-900 dark:text-white">
                    {formatPrice(item.price)}
                  </span>
                  <Link
                    to={`/trade/${item.symbol}`}
                    className="text-xs text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white font-semibold flex items-center gap-1 transition-colors"
                  >
                    Trade Now <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-zinc-400 border-t border-slate-100 dark:border-[#2b3139] pt-2">
                  <span>24h Vol: {item.volume.split(' ')[0]}</span>
                  <span>MCap: {item.marketCapFormatted}</span>
                </div>
              </SpotlightCard>
            );
          })}
        </div>

        {/* Markets Table */}
        <div className="bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl overflow-hidden flex flex-col shadow-xs">
          {/* Table Header Filter */}
          <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 dark:border-[#2b3139] bg-slate-50/70 dark:bg-[#161a1e] text-xs">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg transition-colors font-semibold cursor-pointer ${
                  filter === 'ALL'
                    ? 'bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                }`}
              >
                All Markets
              </button>
              <button
                onClick={() => setFilter('CRYPTO')}
                className={`px-3 py-1.5 rounded-lg transition-colors font-semibold cursor-pointer ${
                  filter === 'CRYPTO'
                    ? 'bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                }`}
              >
                Crypto Spot
              </button>
              <button
                onClick={() => setFilter('FUTURES')}
                className={`px-3 py-1.5 rounded-lg transition-colors font-semibold cursor-pointer flex items-center gap-1.5 ${
                  filter === 'FUTURES'
                    ? 'bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5 text-[#26a69a]" />
                Perpetuals
              </button>
            </div>
            <div className="flex items-center gap-2 text-slate-400 dark:text-zinc-500 text-[11px] font-mono">
              {loading && <RefreshCw className="h-3 w-3 animate-spin text-[#26a69a]" />}
              <span>{filtered.length} active pairs</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-200 dark:border-white/5 bg-slate-50/50 dark:bg-[#0b0e11]">
                <tr>
                  <th className="py-3 px-6 font-normal">Market</th>
                  <th className="py-3 px-4 font-normal text-right">Price</th>
                  <th className="py-3 px-4 font-normal text-right">24h Change</th>
                  <th className="py-3 px-4 font-normal text-right hidden sm:table-cell">24h High</th>
                  <th className="py-3 px-4 font-normal text-right hidden sm:table-cell">24h Low</th>
                  <th className="py-3 px-4 font-normal text-right hidden md:table-cell">24h Volume</th>
                  <th className="py-3 px-4 font-normal text-right hidden lg:table-cell text-slate-900 dark:text-zinc-300 font-semibold">
                    Market Cap
                  </th>
                  {filter === 'FUTURES' && (
                    <th className="py-3 px-4 font-normal text-right text-[#26a69a]">Funding Rate</th>
                  )}
                  <th className="py-3 px-6 font-normal text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-slate-700 dark:text-zinc-300">
                {filtered.map((item) => {
                  const isFav = favorites.has(item.symbol);
                  const isPos = item.change24h >= 0;
                  const isFutures = filter === 'FUTURES';

                  return (
                    <tr
                      key={item.symbol}
                      className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <Star
                            onClick={() => toggleFavorite(item.symbol)}
                            className={`h-4 w-4 cursor-pointer transition-colors ${
                              isFav
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-300 dark:text-zinc-600 hover:text-amber-400'
                            }`}
                          />
                          <div className="flex items-center gap-2.5">
                            <CryptoLogo symbol={item.symbol} size={24} />
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white block text-sm font-sans">
                                {isFutures ? item.perpDisplay : item.display}
                              </span>
                              <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-sans">
                                {item.name}
                                {isFutures && (
                                  <span className="ml-1.5 text-[#26a69a] font-mono">
                                    {item.maxLeverage}x
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right font-bold text-slate-900 dark:text-white text-sm">
                        {formatPrice(item.price)}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-xs font-bold ${
                            isPos
                              ? 'text-emerald-500 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                              : 'text-rose-500 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20'
                          }`}
                        >
                          {isPos ? '+' : ''}
                          {item.change24h.toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right text-slate-600 dark:text-zinc-300 hidden sm:table-cell">
                        {formatPrice(item.high24h)}
                      </td>
                      <td className="py-4 px-4 text-right text-slate-600 dark:text-zinc-300 hidden sm:table-cell">
                        {formatPrice(item.low24h)}
                      </td>
                      <td className="py-4 px-4 text-right text-slate-600 dark:text-zinc-300 font-medium hidden md:table-cell">
                        {item.volume}
                      </td>
                      {/* Market Cap Column */}
                      <td className="py-4 px-4 text-right font-semibold text-slate-900 dark:text-zinc-200 hidden lg:table-cell">
                        {item.marketCapFormatted}
                      </td>
                      {isFutures && (
                        <td className="py-4 px-4 text-right font-mono text-[#26a69a] font-semibold">
                          {item.fundingRateFormatted}
                        </td>
                      )}
                      <td className="py-4 px-6 text-right">
                        {isFutures ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              to={`/trade/${item.symbol}?type=futures&side=long`}
                              className="px-2.5 py-1.5 rounded-lg bg-[#26a69a]/15 hover:bg-[#26a69a]/25 text-[#26a69a] font-semibold text-xs transition-colors border border-[#26a69a]/30"
                            >
                              Long
                            </Link>
                            <Link
                              to={`/trade/${item.symbol}?type=futures&side=short`}
                              className="px-2.5 py-1.5 rounded-lg bg-[#ef5350]/15 hover:bg-[#ef5350]/25 text-[#ef5350] font-semibold text-xs transition-colors border border-[#ef5350]/30"
                            >
                              Short
                            </Link>
                          </div>
                        ) : (
                          <Link
                            to={`/trade/${item.symbol}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-semibold text-xs transition-colors shadow-xs"
                          >
                            Trade <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        )}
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
