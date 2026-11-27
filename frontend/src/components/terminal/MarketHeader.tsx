import { Star, TrendingUp } from 'lucide-react';
import { SUPPORTED_PAIRS } from '@/config/pairs';
import { useMarketStore } from '@/store/useMarketStore';
import { useSearchParams, useLocation } from 'react-router-dom';
import { CryptoLogo } from '@/components/common/CryptoLogo';

interface MarketHeaderProps {
  currentPairId: string;
}

export function MarketHeader({ currentPairId }: MarketHeaderProps) {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const isFutures = searchParams.get('type') === 'futures' || location.pathname.startsWith('/futures');

  const pair = SUPPORTED_PAIRS[currentPairId] || SUPPORTED_PAIRS['BTC_USDT'];
  const { lastPrice, change24h, high24h, low24h, volume24h, markets } = useMarketStore();

  const live = markets.find((m) => m.symbol === currentPairId);

  const safePrice = Number.isFinite(lastPrice) && lastPrice > 0 ? lastPrice : live?.price ?? pair.defaultPrice;
  const safeChange = Number.isFinite(change24h) ? change24h : live?.change24h ?? 0.0;
  const safeHigh = Number.isFinite(high24h) && high24h > 0 ? high24h : live?.high24h ?? safePrice * 1.02;
  const safeLow = Number.isFinite(low24h) && low24h > 0 ? low24h : live?.low24h ?? safePrice * 0.98;
  const safeVol = volume24h && volume24h !== 'undefined' ? volume24h : live?.volume ?? '1.85B USDT';

  const formatPrice = (p: number) => {
    if (p < 0.0001) return p.toFixed(8);
    if (p < 0.01) return p.toFixed(6);
    if (p < 1) return p.toFixed(4);
    return p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const isPositive = safeChange >= 0;

  return (
    <div className="flex h-14 sm:h-16 items-center px-4 sm:px-6 border-b border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#0b0e11] text-slate-800 dark:text-zinc-100 gap-4 sm:gap-6 shrink-0 transition-colors duration-200">
      {/* 1. Pair Selector */}
      <div className="flex items-center gap-3">
        <Star className="h-4 w-4 text-slate-400 dark:text-zinc-600 hover:text-amber-400 cursor-pointer transition-colors" />
        <div className="flex items-center gap-2.5">
          <CryptoLogo symbol={pair.base} size={32} />
          <div className="flex flex-col items-start text-left">
            <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              {isFutures ? pair.perpDisplay : pair.display}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-[#848e9c] font-mono flex items-center gap-1">
              {isFutures ? (
                <>
                  <TrendingUp className="h-3 w-3 text-[#26a69a]" />
                  Perpetual Swap (Up to {pair.maxLeverage}x)
                </>
              ) : (
                'Spot Trading'
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="h-7 w-px bg-slate-200 dark:bg-white/10" />

      {/* 2. Price & 24h Change */}
      <div className="flex items-center gap-3">
        <span
          className={`text-xl sm:text-2xl font-mono font-bold tracking-tight ${
            isPositive ? 'text-[#26a69a]' : 'text-[#ef5350]'
          }`}
        >
          ${formatPrice(safePrice)}
        </span>
        <span
          className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
            isPositive
              ? 'text-[#26a69a] bg-[#26a69a]/10 border border-[#26a69a]/20'
              : 'text-[#ef5350] bg-[#ef5350]/10 border border-[#ef5350]/20'
          }`}
        >
          {isPositive ? '+' : ''}
          {safeChange.toFixed(2)}%
        </span>
      </div>

      <div className="h-7 w-px bg-slate-200 dark:bg-white/10 hidden md:block" />

      {/* 3. 24h Stats Grid */}
      <div className="hidden md:flex items-center gap-6 text-xs font-mono">
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-slate-400 dark:text-[#848e9c] uppercase tracking-wider font-sans">
            24h High
          </span>
          <span className="text-slate-800 dark:text-zinc-200 font-medium">
            ${formatPrice(safeHigh)}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-slate-400 dark:text-[#848e9c] uppercase tracking-wider font-sans">
            24h Low
          </span>
          <span className="text-slate-800 dark:text-zinc-200 font-medium">
            ${formatPrice(safeLow)}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-slate-400 dark:text-[#848e9c] uppercase tracking-wider font-sans">
            24h Volume
          </span>
          <span className="text-slate-800 dark:text-zinc-200 font-medium">{safeVol}</span>
        </div>
        {isFutures && (
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-[#26a69a] uppercase tracking-wider font-sans font-semibold">
              Funding / 8h
            </span>
            <span className="text-[#26a69a] font-medium font-mono">
              {live?.fundingRateFormatted || '+0.0100%'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}