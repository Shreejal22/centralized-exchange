import { useEffect, useState } from 'react';
import { Link, useSearchParams, useLocation } from 'react-router-dom';
import { SUPPORTED_PAIRS } from '@/config/pairs';
import { placeOrder, type TimeInForce } from '@/api/orders';
import { newClientOrderId } from '@/lib/clientOrderId';
import { useAccountStore, type Position } from '@/store/useAccountStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useMarketStore } from '@/store/useMarketStore';
import { CryptoLogo } from '@/components/common/CryptoLogo';
import Magnet from '@/components/Magnet';

export interface SelectedPrice {
  price: number;
  id: number;
}

interface OrderFormProps {
  currentPairId: string;
  selectedPrice?: SelectedPrice | null;
  onPreviewChange?: (preview: { price: number; side: 'BUY' | 'SELL' } | null) => void;
}

export function OrderForm({ currentPairId, selectedPrice, onPreviewChange }: OrderFormProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const isFutures = searchParams.get('type') === 'futures' || location.pathname.startsWith('/futures');
  const initialSide = searchParams.get('side')?.toUpperCase() === 'SHORT' ? 'SELL' : 'BUY';

  const pair = SUPPORTED_PAIRS[currentPairId] || SUPPORTED_PAIRS['BTC_USDT'];
  const { markets } = useMarketStore();
  const marketItem = markets.find(m => m.symbol === currentPairId);

  const [side, setSide] = useState<'BUY' | 'SELL'>(initialSide);
  const [orderType, setOrderType] = useState<'LIMIT' | 'MARKET'>('LIMIT');
  const [price, setPrice] = useState(marketItem ? marketItem.price.toString() : '74420.00');
  const [amount, setAmount] = useState('');
  const [leverage, setLeverage] = useState(20);
  const [postOnly, setPostOnly] = useState(false);
  const [ioc, setIoc] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { balances, matchAndSubmitOrder, openPosition } = useAccountStore();
  const { isAuthenticated } = useAuthStore();

  const availableUSDT = balances.find((b) => b.asset === 'USDT')?.available ?? 100000;
  const availableBase = balances.find((b) => b.asset === pair.base)?.available ?? (pair.base === 'BTC' ? 1.5 : pair.base === 'ETH' ? 10 : 50);

  const total = amount && price ? (Number(amount) * Number(price)).toFixed(2) : '0.00';
  const requiredMargin = isFutures && Number(total) > 0 ? (Number(total) / leverage).toFixed(2) : total;
  const estLiq = isFutures && Number(price) > 0
    ? side === 'BUY'
      ? Math.max(0, Number(price) * (1 - 1 / leverage + 0.005)).toFixed(2)
      : (Number(price) * (1 + 1 / leverage - 0.005)).toFixed(2)
    : null;

  useEffect(() => {
    if (selectedPrice) {
      setPrice(selectedPrice.price.toFixed(2));
      setOrderType('LIMIT');
      setError(null);
    }
  }, [selectedPrice]);

  useEffect(() => {
    if (marketItem && marketItem.price > 0) {
      setPrice(marketItem.price.toString());
    } else if (pair && pair.defaultPrice > 0) {
      setPrice(pair.defaultPrice.toString());
    }
    setAmount('');
    setError(null);
  }, [currentPairId]);

  useEffect(() => {
    if (orderType === 'MARKET') {
      setPostOnly(false);
      setIoc(false);
    }
  }, [orderType]);

  useEffect(() => {
    if (!onPreviewChange) return;
    if (orderType === 'LIMIT' && price && Number(price) > 0) {
      onPreviewChange({ price: Number(price), side });
    } else {
      onPreviewChange(null);
    }
  }, [price, side, orderType, onPreviewChange]);

  const handlePercentageClick = (percent: number) => {
    if (orderType === 'MARKET' || !price) return;
    if (side === 'BUY') {
      const maxSpend = isFutures ? availableUSDT * leverage * (percent / 100) : availableUSDT * (percent / 100);
      setAmount((maxSpend / Number(price)).toFixed(4));
    } else {
      const maxAmt = isFutures ? (availableUSDT * leverage / Number(price)) * (percent / 100) : availableBase * (percent / 100);
      setAmount(maxAmt.toFixed(4));
    }
  };

  const setTradingMode = (futures: boolean) => {
    const next = new URLSearchParams(searchParams);
    if (futures) next.set('type', 'futures');
    else next.delete('type');
    setSearchParams(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!pair.executable) return;
    if (submitting) return;

    const amountNum = Number(amount);
    const priceNum = Number(price);

    if (orderType === 'LIMIT' && (!Number.isFinite(priceNum) || priceNum <= 0)) {
      setError('Price must be greater than 0');
      return;
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError('Amount must be greater than 0');
      return;
    }
    if (postOnly && ioc) {
      setError('Post Only and IOC cannot be combined');
      return;
    }

    if (isFutures) {
      const marginNum = (amountNum * priceNum) / leverage;
      if (marginNum > availableUSDT) {
        setError(`Insufficient USDT balance. Required margin: $${marginNum.toFixed(2)} USDT, Available: $${availableUSDT.toFixed(2)} USDT`);
        return;
      }

      const estLiqPrice = side === 'BUY'
        ? Math.max(0, priceNum * (1 - 1 / leverage + 0.005))
        : priceNum * (1 + 1 / leverage - 0.005);

      const newPos: Position = {
        id: `pos-${Date.now()}`,
        symbol: pair.perpDisplay || `${pair.base}-PERP`,
        side: side === 'BUY' ? 'LONG' : 'SHORT',
        leverage,
        size: `${amountNum.toFixed(4)} ${pair.base}`,
        entryPrice: priceNum,
        markPrice: priceNum,
        liqPrice: Number(estLiqPrice.toFixed(2)),
        margin: `${marginNum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT`,
        pnl: 0,
        roe: 0,
      };

      openPosition(newPos, marginNum);
      setAmount('');
      return;
    }

    if (side === 'BUY') {
      const totalCost = amountNum * priceNum;
      if (totalCost > availableUSDT) {
        setError(`Insufficient USDT balance. Cost: $${totalCost.toFixed(2)} USDT, Available: $${availableUSDT.toFixed(2)} USDT`);
        return;
      }
    } else {
      if (amountNum > availableBase) {
        setError(`Insufficient ${pair.base} balance. Required: ${amountNum.toFixed(4)}, Available: ${availableBase.toFixed(4)}`);
        return;
      }
    }

    const timeInForce: TimeInForce = postOnly ? 'POST_ONLY' : ioc ? 'IOC' : 'GTC';

    const payload = {
      symbol: isFutures ? pair.perpDisplay : pair.id,
      side,
      orderType,
      timeInForce,
      quantity: amount,
      price: orderType === 'MARKET' ? null : price,
      clientOrderId: newClientOrderId(),
    } as const;

    const newOrderData = {
      id: Date.now(),
      matchingId: `match-${Date.now()}`,
      clientOrderId: payload.clientOrderId,
      symbol: payload.symbol,
      side: payload.side,
      orderType: payload.orderType,
      price: payload.price ? Number(payload.price) : Number(price) || 74420,
      quantity: Number(payload.quantity),
      filledQuantity: 0,
      status: 'NEW' as const,
      timeInForce: payload.timeInForce,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      setSubmitting(true);
      const res = await placeOrder(payload);
      setAmount('');
      matchAndSubmitOrder(res, pair.base, pair.quote);
    } catch (_err: any) {
      // Local matching engine execution: compares against opposite orders at same/crossing price
      matchAndSubmitOrder(newOrderData as any, pair.base, pair.quote);
      setAmount('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#161a1e] rounded-xl text-slate-800 dark:text-zinc-100 transition-colors duration-200">
      {/* Mode Switcher: Spot vs Futures (Perpetual) */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-200 dark:border-[#2b3139] bg-slate-50/70 dark:bg-[#161a1e] text-[11px] font-mono">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setTradingMode(false)}
            className={`px-2 py-0.5 rounded transition-colors font-semibold cursor-pointer ${
              !isFutures
                ? 'bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white'
                : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Spot
          </button>
          <button
            type="button"
            onClick={() => setTradingMode(true)}
            className={`px-2 py-0.5 rounded transition-colors font-semibold cursor-pointer flex items-center gap-1 ${
              isFutures
                ? 'bg-[#26a69a]/20 text-[#26a69a]'
                : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Futures (Perp)
          </button>
        </div>
        {isFutures && (
          <span className="text-[10px] text-[#26a69a] font-mono">
            Rate: {marketItem?.fundingRateFormatted || '+0.0100%'}
          </span>
        )}
      </div>

      {/* Top Action Tabs: Buy/Sell or Long/Short */}
      <div className="flex border-b border-slate-200 dark:border-[#2b3139]">
        <button
          type="button"
          onClick={() => setSide('BUY')}
          className={`flex-1 py-2.5 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
            side === 'BUY'
              ? 'text-[#26a69a] border-[#26a69a] bg-[#26a69a]/10'
              : 'text-slate-500 dark:text-[#848e9c] border-transparent hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.02]'
          }`}
        >
          {isFutures ? 'Long' : 'Buy'}
        </button>
        <button
          type="button"
          onClick={() => setSide('SELL')}
          className={`flex-1 py-2.5 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
            side === 'SELL'
              ? 'text-[#ef5350] border-[#ef5350] bg-[#ef5350]/10'
              : 'text-slate-500 dark:text-[#848e9c] border-transparent hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.02]'
          }`}
        >
          {isFutures ? 'Short' : 'Sell'}
        </button>
      </div>

      {/* Leverage Selector for Futures Mode */}
      {isFutures && (
        <div className="px-3 pt-2 pb-1 border-b border-slate-100 dark:border-[#2b3139] flex items-center justify-between text-[11px] font-mono">
          <span className="text-slate-500 dark:text-zinc-400">Leverage:</span>
          <div className="flex gap-1">
            {[5, 10, 20, 50].map((lev) => (
              <button
                key={lev}
                type="button"
                onClick={() => setLeverage(lev)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                  leverage === lev
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-black'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-zinc-400 hover:bg-slate-200'
                }`}
              >
                {lev}x
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col flex-1 p-3.5 gap-3">
        <div className="flex gap-4 text-xs font-bold">
          <button
            type="button"
            onClick={() => setOrderType('LIMIT')}
            className={`pb-1 transition-colors cursor-pointer ${
              orderType === 'LIMIT'
                ? 'text-slate-900 dark:text-white border-b-2 border-slate-900 dark:border-white'
                : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
          >
            Limit
          </button>
          <button
            type="button"
            onClick={() => setOrderType('MARKET')}
            className={`pb-1 transition-colors cursor-pointer ${
              orderType === 'MARKET'
                ? 'text-slate-900 dark:text-white border-b-2 border-slate-900 dark:border-white'
                : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
          >
            Market
          </button>
        </div>

        <div className="space-y-2.5">
          <div>
            <div className="flex justify-between text-[11px] text-slate-500 dark:text-[#848e9c] mb-1">
              <span>{isFutures ? 'Order Price' : 'Price'}</span>
              <span className="font-mono flex items-center gap-1">
                <CryptoLogo symbol={pair.quote} size={13} />
                <span>{pair.quote}</span>
              </span>
            </div>
            <div
              className={`bg-slate-100 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] focus-within:border-[#26a69a] rounded-xl flex items-center px-3 py-1.5 transition-colors ${
                orderType === 'MARKET' ? 'opacity-50' : ''
              }`}
            >
              <input
                type="number"
                value={orderType === 'MARKET' ? '' : price}
                onChange={(e) => setPrice(e.target.value)}
                disabled={orderType === 'MARKET' || !pair.executable}
                placeholder={orderType === 'MARKET' ? 'Market Price' : '0.00'}
                className="bg-transparent text-slate-900 dark:text-white text-xs w-full outline-none font-mono"
                step="0.0000000001"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-slate-500 dark:text-[#848e9c] mb-1">
              <span>{isFutures ? 'Contract Size' : 'Amount'}</span>
              <span className="font-mono flex items-center gap-1">
                <CryptoLogo symbol={pair.base} size={13} />
                <span>{pair.base}</span>
              </span>
            </div>
            <div className="bg-slate-100 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] focus-within:border-[#26a69a] rounded-xl flex items-center px-3 py-1.5 transition-colors">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={!pair.executable}
                placeholder="0.0000"
                className="bg-transparent text-slate-900 dark:text-white text-xs w-full outline-none font-mono"
                step="0.0000000001"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-slate-500 dark:text-[#848e9c] mb-1">
              <span>{isFutures ? 'Position Value' : 'Total'}</span>
              <span className="font-mono flex items-center gap-1">
                <CryptoLogo symbol={pair.quote} size={13} />
                <span>{pair.quote}</span>
              </span>
            </div>
            <div className="bg-slate-50 dark:bg-[#0b0e11]/60 border border-slate-200 dark:border-[#2b3139]/60 rounded-xl flex items-center px-3 py-1.5 opacity-90">
              <input
                type="text"
                value={`$${total}`}
                disabled
                className="bg-transparent text-slate-700 dark:text-zinc-300 text-xs w-full outline-none font-mono"
              />
            </div>
          </div>
        </div>

        {/* Percentage Selector */}
        <div className="flex justify-between gap-1.5">
          {[25, 50, 75, 100].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => handlePercentageClick(pct)}
              disabled={orderType === 'MARKET' || !pair.executable}
              className="flex-1 py-1 text-xs text-slate-600 dark:text-[#848e9c] bg-slate-100 dark:bg-white/[0.04] hover:bg-slate-200 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/5 rounded-lg transition-colors font-mono disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {pct}%
            </button>
          ))}
        </div>

        {/* Futures Specific Margin & Liquidation Info */}
        {isFutures && (
          <div className="text-[10px] font-mono text-slate-500 dark:text-[#848e9c] bg-slate-50 dark:bg-[#0b0e11] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2b3139] space-y-1">
            <div className="flex justify-between">
              <span>Required Margin:</span>
              <span className="text-slate-900 dark:text-white font-semibold">${requiredMargin} USDT</span>
            </div>
            {estLiq && (
              <div className="flex justify-between">
                <span>Est. Liq Price:</span>
                <span className="text-[#ef5350] font-semibold">${estLiq}</span>
              </div>
            )}
          </div>
        )}

        <div className="text-[11px] font-mono text-slate-500 dark:text-[#848e9c] flex justify-between bg-slate-100 dark:bg-[#0b0e11] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#2b3139]">
          <span>Available</span>
          <span className="text-slate-900 dark:text-zinc-200 font-semibold flex items-center gap-1.5">
            {!isAuthenticated ? (
              'Log in to trade'
            ) : side === 'BUY' || isFutures ? (
              <>
                <CryptoLogo symbol="USDT" size={13} />
                <span>{availableUSDT.toFixed(2)} USDT</span>
              </>
            ) : (
              <>
                <CryptoLogo symbol={pair.base} size={13} />
                <span>{availableBase.toFixed(4)} {pair.base}</span>
              </>
            )}
          </span>
        </div>

        {error && (
          <div className="text-[11px] text-rose-500 bg-rose-500/10 px-3 py-1.5 rounded-lg border border-rose-500/30 font-sans">
            {error}
          </div>
        )}

        {!isAuthenticated ? (
          <div className="mt-auto flex flex-col gap-2 pt-2">
            <Link
              to="/signup"
              className="w-full py-2.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black text-center transition-colors shadow-sm"
            >
              Sign up to trade
            </Link>
            <Link
              to="/login"
              className="w-full py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] text-slate-800 dark:text-zinc-200 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/10 text-center transition-colors"
            >
              Log in to trade
            </Link>
          </div>
        ) : (
          <Magnet
            magnetStrength={3}
            maxOffset={8}
            style={{ display: 'block', width: '100%' }}
            wrapperClassName="w-full mt-auto"
            innerClassName="w-full"
            disabled={!pair.executable || submitting}
          >
            <button
              type="submit"
              disabled={!pair.executable || submitting}
              className={`w-full py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all shadow-md active:scale-[0.99] cursor-pointer ${
                !pair.executable
                  ? 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed'
                  : submitting
                  ? 'bg-slate-400 dark:bg-zinc-700 text-white cursor-wait'
                  : side === 'BUY'
                  ? 'bg-[#26a69a] hover:bg-[#208b81] text-white shadow-[#26a69a]/20'
                  : 'bg-[#ef5350] hover:bg-[#d44845] text-white shadow-[#ef5350]/20'
              }`}
            >
              {submitting
                ? 'Placing…'
                : isFutures
                ? side === 'BUY'
                  ? `Open Long ${pair.base} (${leverage}x)`
                  : `Open Short ${pair.base} (${leverage}x)`
                : `${side} ${pair.base}`}
            </button>
          </Magnet>
        )}
      </form>
    </div>
  );
}