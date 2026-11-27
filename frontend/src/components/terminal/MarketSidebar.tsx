import { useState, useMemo, useEffect } from 'react';
import { SUPPORTED_PAIRS } from '@/config/pairs';
import { useMarketStore } from '@/store/useMarketStore';
import { Link, useParams, useSearchParams, useLocation, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { CryptoLogo } from '@/components/common/CryptoLogo';

export function MarketSidebar() {
  const { pair: currentPairId } = useParams<{ pair: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isFutures = searchParams.get('type') === 'futures' || location.pathname.startsWith('/futures');

  const { markets } = useMarketStore();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'spot' | 'futures'>(isFutures ? 'futures' : 'spot');

  useEffect(() => {
    setTab(isFutures ? 'futures' : 'spot');
  }, [isFutures]);

  const pairsList = useMemo(() => {
    return Object.values(SUPPORTED_PAIRS).map((p) => {
      const live = markets.find((m) => m.symbol === p.id);
      return {
        id: p.id,
        base: p.base,
        quote: p.quote,
        display: p.display,
        perpDisplay: p.perpDisplay,
        name: p.name,
        icon: p.symbolIcon,
        maxLeverage: p.maxLeverage,
        price: live?.price ?? p.defaultPrice,
        change24h: live?.change24h ?? 0.0,
      };
    });
  }, [markets]);

  const filtered = useMemo(() => {
    return pairsList.filter((p) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        p.id.toLowerCase().includes(q) ||
        p.display.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.perpDisplay.toLowerCase().includes(q)
      );
    });
  }, [pairsList, search]);

  const handleTabChange = (newTab: 'spot' | 'futures') => {
    setTab(newTab);
    if (newTab === 'futures') {
      if (location.pathname.startsWith('/trade')) {
        const next = new URLSearchParams(searchParams);
        next.set('type', 'futures');
        setSearchParams(next);
      } else {
        navigate(`/futures/${currentPairId || 'BTC_USDT'}`);
      }
    } else {
      if (location.pathname.startsWith('/futures')) {
        navigate(`/trade/${currentPairId || 'BTC_USDT'}`);
      } else {
        const next = new URLSearchParams(searchParams);
        next.delete('type');
        setSearchParams(next);
      }
    }
  };

  const formatPrice = (p: number) => {
    if (p < 0.0001) return p.toFixed(8);
    if (p < 0.01) return p.toFixed(6);
    if (p < 1) return p.toFixed(4);
    return p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  return (
    <div className="w-64 border border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#161a1e] rounded-xl flex flex-col shrink-0 hidden lg:flex overflow-hidden transition-colors duration-200 shadow-xs">
      {/* Search Input */}
      <div className="p-2 border-b border-slate-200 dark:border-[#2b3139]">
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] rounded-lg px-2.5 py-1.5 focus-within:border-[#26a69a]">
          <Search className="h-3 w-3 text-slate-400 dark:text-zinc-500 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search 20 pairs..."
            className="w-full bg-transparent text-xs text-slate-900 dark:text-white outline-none placeholder:text-slate-400 dark:placeholder:text-zinc-600 font-sans"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex text-xs border-b border-slate-200 dark:border-[#2b3139] bg-slate-50/50 dark:bg-[#161a1e]">
        <button
          onClick={() => handleTabChange('spot')}
          className={`flex-1 py-2 font-bold uppercase tracking-wider transition-colors cursor-pointer ${
            tab === 'spot'
              ? 'text-slate-900 dark:text-white border-b-2 border-slate-900 dark:border-white bg-slate-100 dark:bg-white/5'
              : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Spot
        </button>
        <button
          onClick={() => handleTabChange('futures')}
          className={`flex-1 py-2 font-bold uppercase tracking-wider transition-colors cursor-pointer ${
            tab === 'futures'
              ? 'text-slate-900 dark:text-white border-b-2 border-[#26a69a] bg-[#26a69a]/10 text-[#26a69a]'
              : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Perps
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-3 px-3 py-1.5 text-[10px] text-slate-400 dark:text-[#848e9c] uppercase tracking-wider border-b border-slate-100 dark:border-white/5 bg-slate-50/30 dark:bg-[#161a1e]">
          <span>Pair</span>
          <span className="text-right">Price</span>
          <span className="text-right">24h</span>
        </div>

        {filtered.map((p) => {
          const isActive = p.id === currentPairId;
          const isPos = p.change24h >= 0;
          const targetUrl = tab === 'futures' 
            ? (location.pathname.startsWith('/futures') ? `/futures/${p.id}` : `/trade/${p.id}?type=futures`) 
            : `/trade/${p.id}`;

          return (
            <Link
              key={p.id}
              to={targetUrl}
              className={`grid grid-cols-3 px-3 py-2 text-xs transition-colors items-center ${
                isActive
                  ? 'bg-slate-100 dark:bg-white/5 border-l-2 border-[#26a69a]'
                  : 'hover:bg-slate-50 dark:hover:bg-white/[0.04]'
              }`}
            >
              <span
                className={`font-semibold flex items-center gap-1.5 truncate ${
                  isActive ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-zinc-300'
                }`}
              >
                <CryptoLogo symbol={p.base} size={16} />
                <span className="truncate">{tab === 'futures' ? p.perpDisplay : p.display}</span>
              </span>
              <span className="text-right text-slate-800 dark:text-zinc-200 font-mono text-[11px] truncate">
                ${formatPrice(p.price)}
              </span>
              <span
                className={`text-right font-mono font-medium text-[11px] ${
                  isPos ? 'text-[#26a69a]' : 'text-[#ef5350]'
                }`}
              >
                {isPos ? '+' : ''}
                {p.change24h.toFixed(1)}%
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}