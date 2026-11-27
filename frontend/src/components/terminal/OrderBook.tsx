import { useMemo, useState } from 'react';
import { useOrderBookData } from '@/hooks/useOrderBookData';
import { useMarketStore } from '@/store/useMarketStore';
import {
  AGGREGATIONS,
  aggregateLevels,
  calculateSpread,
  type Aggregation,
} from '@/lib/aggregation';
import { ArrowUp, ArrowDown, ChevronDown } from 'lucide-react';

interface OrderBookProps {
  currentPairId: string;
  onPriceClick?: (price: number) => void;
}

type BookViewMode = 'BOTH' | 'BIDS' | 'ASKS';

export function OrderBook({ currentPairId, onPriceClick }: OrderBookProps) {
  const displayPair = currentPairId.replace('_', '/');
  const [base, quote] = displayPair.split('/');
  const [activeTab, setActiveTab] = useState<'BOOK' | 'TRADES'>('BOOK');
  const [viewMode, setViewMode] = useState<BookViewMode>('BOTH');
  const [aggregation, setAggregation] = useState<Aggregation>(0.1);
  const [aggDropdownOpen, setAggDropdownOpen] = useState(false);

  const { bids, asks } = useOrderBookData(currentPairId);
  const { lastPrice, recentTrades, change24h } = useMarketStore();

  const pairMarket = useMarketStore.getState().markets.find((m) => m.symbol === currentPairId);
  const safeLastPrice = Number.isFinite(lastPrice) && lastPrice > 0 
    ? lastPrice 
    : pairMarket?.price ?? (bids[0]?.price || asks[0]?.price || 64281.61);
  const isPositive = (change24h ?? 0) >= 0;
  const spread = useMemo(() => calculateSpread(bids, asks), [bids, asks]);

  // Aggregate levels
  const rawAskLevels = useMemo(
    () => aggregateLevels(asks, aggregation, 'ask'),
    [asks, aggregation]
  );

  const rawBidLevels = useMemo(
    () => aggregateLevels(bids, aggregation, 'bid'),
    [bids, aggregation]
  );

  // Determine row count based on viewMode
  const maxRows = viewMode === 'BOTH' ? 12 : 24;
  const askLevels = useMemo(() => {
    if (viewMode === 'BIDS') return [];
    return rawAskLevels.slice(-maxRows);
  }, [rawAskLevels, viewMode, maxRows]);

  const bidLevels = useMemo(() => {
    if (viewMode === 'ASKS') return [];
    return rawBidLevels.slice(0, maxRows);
  }, [rawBidLevels, viewMode, maxRows]);

  // Depth ratio calculation for bottom bar (Backpack style e.g. 59% vs 41%)
  const { bidRatio, askRatio } = useMemo(() => {
    const totalBidVol = bidLevels.reduce((acc, lvl) => acc + lvl.size, 0);
    const totalAskVol = askLevels.reduce((acc, lvl) => acc + lvl.size, 0);
    const sum = totalBidVol + totalAskVol;
    if (sum === 0) return { bidRatio: 50, askRatio: 50 };
    const bRatio = Math.round((totalBidVol / sum) * 100);
    return { bidRatio: bRatio, askRatio: 100 - bRatio };
  }, [bidLevels, askLevels]);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#161a1e] text-slate-800 dark:text-zinc-100 font-mono text-xs select-none transition-colors duration-200">
      {/* ============================================================ */}
      {/* 1. Header Toolbar (Backpack Layout)                          */}
      {/* ============================================================ */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-[#2b3139] bg-slate-50/50 dark:bg-[#161a1e] shrink-0">
        {/* Book / Trades Tab Switcher */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#0b0e11] p-0.5 rounded-lg border border-slate-200 dark:border-[#2b3139]">
          <button
            type="button"
            onClick={() => setActiveTab('BOOK')}
            className={`px-3 py-1 rounded-md font-sans text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'BOOK'
                ? 'bg-white dark:bg-[#1e2329] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-800 dark:hover:text-zinc-200'
            }`}
          >
            Book
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('TRADES')}
            className={`px-3 py-1 rounded-md font-sans text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'TRADES'
                ? 'bg-white dark:bg-[#1e2329] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-800 dark:hover:text-zinc-200'
            }`}
          >
            Trades
          </button>
        </div>

        {/* View Mode Icons & Aggregation Selector */}
        {activeTab === 'BOOK' && (
          <div className="flex items-center gap-2">
            {/* Split View Icons (Both, Bids only, Asks only) */}
            <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-[#0b0e11] p-0.5 rounded-lg border border-slate-200 dark:border-[#2b3139]">
              {/* Both View */}
              <button
                type="button"
                onClick={() => setViewMode('BOTH')}
                title="Both Asks and Bids"
                className={`p-1 rounded transition-colors cursor-pointer ${
                  viewMode === 'BOTH' ? 'bg-white dark:bg-[#1e2329]' : 'opacity-40 hover:opacity-100'
                }`}
              >
                <div className="flex flex-col gap-0.5 w-3.5 h-3.5 justify-center">
                  <div className="h-1 bg-[#ef5350] rounded-xs w-full" />
                  <div className="h-1 bg-[#26a69a] rounded-xs w-full" />
                </div>
              </button>

              {/* Bids Only */}
              <button
                type="button"
                onClick={() => setViewMode('BIDS')}
                title="Bids Only"
                className={`p-1 rounded transition-colors cursor-pointer ${
                  viewMode === 'BIDS' ? 'bg-white dark:bg-[#1e2329]' : 'opacity-40 hover:opacity-100'
                }`}
              >
                <div className="flex flex-col gap-0.5 w-3.5 h-3.5 justify-center">
                  <div className="h-1 bg-[#26a69a] rounded-xs w-full" />
                  <div className="h-1 bg-[#26a69a] rounded-xs w-full" />
                </div>
              </button>

              {/* Asks Only */}
              <button
                type="button"
                onClick={() => setViewMode('ASKS')}
                title="Asks Only"
                className={`p-1 rounded transition-colors cursor-pointer ${
                  viewMode === 'ASKS' ? 'bg-white dark:bg-[#1e2329]' : 'opacity-40 hover:opacity-100'
                }`}
              >
                <div className="flex flex-col gap-0.5 w-3.5 h-3.5 justify-center">
                  <div className="h-1 bg-[#ef5350] rounded-xs w-full" />
                  <div className="h-1 bg-[#ef5350] rounded-xs w-full" />
                </div>
              </button>
            </div>

            {/* Aggregation Selector Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAggDropdownOpen(!aggDropdownOpen)}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] text-[11px] font-mono text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-zinc-600 transition-colors cursor-pointer"
              >
                <span>{aggregation}</span>
                <ChevronDown className="h-3 w-3 text-slate-400 dark:text-zinc-500" />
              </button>

              {aggDropdownOpen && (
                <div 
                  className="absolute right-0 mt-1 w-20 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-lg shadow-xl z-30 py-1 text-[11px] font-mono"
                  onMouseLeave={() => setAggDropdownOpen(false)}
                >
                  {AGGREGATIONS.map((agg) => (
                    <button
                      key={agg}
                      type="button"
                      onClick={() => {
                        setAggregation(agg);
                        setAggDropdownOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-1 transition-colors cursor-pointer ${
                        aggregation === agg
                          ? 'bg-[#26a69a]/15 text-[#26a69a] font-bold'
                          : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      {agg}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {activeTab === 'BOOK' ? (
        <>
          {/* ============================================================ */}
          {/* 2. Column Headers: Price (left), Size (middle), Total (right)*/}
          {/* ============================================================ */}
          <div className="grid grid-cols-3 px-3 py-1.5 text-[11px] font-sans font-medium text-slate-400 dark:text-[#848e9c] border-b border-slate-100 dark:border-[#2b3139]/40 bg-slate-50/30 dark:bg-[#161a1e] shrink-0">
            <span className="text-left">Price ({quote || 'USD'})</span>
            <span className="text-right">Size ({base || 'BTC'})</span>
            <span className="text-right">Total ({base || 'BTC'})</span>
          </div>

          {/* ============================================================ */}
          {/* 3. Asks List (Red)                                           */}
          {/* ============================================================ */}
          {viewMode !== 'BIDS' && (
            <div className="flex flex-col flex-1 justify-end overflow-hidden py-0.5">
              {askLevels.map((level, idx) => (
                <button
                  key={`ask-tier-${idx}`}
                  type="button"
                  onClick={() => onPriceClick?.(level.price)}
                  className="relative grid grid-cols-3 px-3 py-[2px] text-left hover:bg-[#ef5350]/10 transition-colors cursor-pointer group"
                >
                  {/* Subtle depth bar blending into dark background */}
                  <div
                    className="absolute right-0 top-0 bottom-0 bg-[#ef5350]/[0.10] dark:bg-[#ef5350]/[0.12] transition-all duration-300 ease-out pointer-events-none group-hover:bg-[#ef5350]/[0.20]"
                    style={{ width: `${Math.min(level.depthPct * 100, 100)}%` }}
                  />
                  {/* Price (Brighter color) */}
                  <span className="relative z-10 text-[#ef5350] font-semibold tracking-tight text-left">
                    {level.price.toFixed(2)}
                  </span>
                  {/* Size (Dimmer text color) */}
                  <span className="relative z-10 text-right text-slate-600 dark:text-[#848e9c] font-normal">
                    {level.size.toFixed(4)}
                  </span>
                  {/* Total (Dimmer text color) */}
                  <span className="relative z-10 text-right text-slate-400 dark:text-zinc-500 font-normal">
                    {level.total.toFixed(4)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* ============================================================ */}
          {/* 4. Middle Center: Prominent Market Price & Spread            */}
          {/* ============================================================ */}
          <div className="flex items-center justify-between px-3 py-2 bg-slate-50/70 dark:bg-[#0b0e11] border-y border-slate-200 dark:border-[#2b3139] my-0.5 shrink-0">
            <div className="flex items-center gap-2">
              <span className={`text-base sm:text-lg font-bold font-mono tracking-tight flex items-center gap-1 ${
                isPositive ? 'text-[#26a69a]' : 'text-[#ef5350]'
              }`}>
                {isPositive ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />}
                {safeLastPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            <div className="text-[11px] text-right font-mono text-slate-400 dark:text-[#848e9c]">
              <span className="text-[10px] uppercase font-sans mr-1 text-slate-400 dark:text-zinc-500">Spread</span>
              <span className="text-slate-700 dark:text-zinc-300 font-semibold">
                {spread.absolute !== null ? spread.absolute.toFixed(2) : '0.10'}
              </span>
              {spread.bps !== null && (
                <span className="text-slate-400 dark:text-zinc-500 text-[10px]">
                  {' '}({spread.bps.toFixed(1)} bps)
                </span>
              )}
            </div>
          </div>

          {/* ============================================================ */}
          {/* 5. Bids List (Green)                                         */}
          {/* ============================================================ */}
          {viewMode !== 'ASKS' && (
            <div className="flex flex-col flex-1 overflow-hidden py-0.5">
              {bidLevels.map((level, idx) => (
                <button
                  key={`bid-tier-${idx}`}
                  type="button"
                  onClick={() => onPriceClick?.(level.price)}
                  className="relative grid grid-cols-3 px-3 py-[2px] text-left hover:bg-[#26a69a]/10 transition-colors cursor-pointer group"
                >
                  {/* Subtle depth bar blending into dark background */}
                  <div
                    className="absolute right-0 top-0 bottom-0 bg-[#26a69a]/[0.10] dark:bg-[#26a69a]/[0.12] transition-all duration-300 ease-out pointer-events-none group-hover:bg-[#26a69a]/[0.20]"
                    style={{ width: `${Math.min(level.depthPct * 100, 100)}%` }}
                  />
                  {/* Price (Brighter color) */}
                  <span className="relative z-10 text-[#26a69a] font-semibold tracking-tight text-left">
                    {level.price.toFixed(2)}
                  </span>
                  {/* Size (Dimmer text color) */}
                  <span className="relative z-10 text-right text-slate-600 dark:text-[#848e9c] font-normal">
                    {level.size.toFixed(4)}
                  </span>
                  {/* Total (Dimmer text color) */}
                  <span className="relative z-10 text-right text-slate-400 dark:text-zinc-500 font-normal">
                    {level.total.toFixed(4)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* ============================================================ */}
          {/* 6. Bottom Ratio Bar (Backpack Style e.g. 59% / 41%)          */}
          {/* ============================================================ */}
          <div className="px-3 py-1.5 border-t border-slate-200 dark:border-[#2b3139] bg-slate-50/50 dark:bg-[#161a1e] shrink-0 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono font-semibold">
              <span className="text-[#26a69a]">{bidRatio}%</span>
              <span className="text-slate-400 dark:text-zinc-500 font-sans text-[9px] uppercase tracking-wider">Depth Balance</span>
              <span className="text-[#ef5350]">{askRatio}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#0b0e11]">
              <div 
                style={{ width: `${bidRatio}%` }} 
                className="bg-[#26a69a] h-full transition-all duration-300" 
              />
              <div 
                style={{ width: `${askRatio}%` }} 
                className="bg-[#ef5350] h-full transition-all duration-300" 
              />
            </div>
          </div>
        </>
      ) : (
        /* ============================================================ */
        /* Trades Tab Content                                           */
        /* ============================================================ */
        <div className="flex flex-col flex-1 min-h-0">
          <div className="grid grid-cols-3 px-3 py-2 text-[11px] font-sans font-medium text-slate-400 dark:text-[#848e9c] border-b border-slate-200 dark:border-[#2b3139]/40 bg-slate-50/40 dark:bg-[#161a1e] shrink-0">
            <span>Price ({quote || 'USD'})</span>
            <span className="text-right">Size ({base || 'BTC'})</span>
            <span className="text-right">Time</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.02]">
            {recentTrades.length === 0 ? (
              <div className="text-center text-slate-400 dark:text-[#848e9c] py-8 text-xs font-sans">
                No recent trades yet
              </div>
            ) : (
              recentTrades.map((trade) => (
                <div
                  key={trade.id}
                  onClick={() => onPriceClick?.(trade.price)}
                  className="grid grid-cols-3 px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer transition-colors text-xs font-mono"
                >
                  <span className={`font-semibold ${trade.isBuyerMaker ? 'text-[#ef5350]' : 'text-[#26a69a]'}`}>
                    {trade.price.toFixed(2)}
                  </span>
                  <span className="text-right text-slate-600 dark:text-[#848e9c]">{trade.size.toFixed(4)}</span>
                  <span className="text-right text-slate-400 dark:text-zinc-500 text-[11px]">{trade.time}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}