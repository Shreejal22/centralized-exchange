import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MarketHeader } from '@/components/terminal/MarketHeader';
import { OrderBook } from '@/components/terminal/OrderBook';
import { OrderForm } from '@/components/terminal/OrderForm';
import { BottomPanels } from '@/components/terminal/BottomPanels';
import { Chart } from '@/components/terminal/Chart';
import { MarketSidebar } from '@/components/terminal/MarketSidebar';
import { Navbar } from '@/components/layout/Navbar';
import DotGrid from '@/components/DotGrid';
import { wsService } from '../../lib/websocket';
import { useMarketStore } from '@/store/useMarketStore';
import { useAccountStore } from '@/store/useAccountStore';
import { useAuthStore } from '@/store/useAuthStore';
import { fetchBalances, fetchOpenOrders } from '@/api/account';
import { API_BASE } from '@/config/api';
import { useLiveMarkets } from '@/api/liveMarkets';

export interface TerminalPageProps {
  defaultFutures?: boolean;
}

export function TerminalPage({ defaultFutures: _defaultFutures = false }: TerminalPageProps) {
  const { pair } = useParams<{ pair: string }>();
  const currentPairId = pair || 'BTC_USDT';

  useLiveMarkets(15000);
  const { updateTicker, addTrade, setActivePair } = useMarketStore();

  useEffect(() => {
    setActivePair(currentPairId);
    const liveItem = useMarketStore.getState().markets.find((m) => m.symbol === currentPairId);
    if (liveItem && liveItem.price > 0) {
      updateTicker(liveItem.price, liveItem.change24h, liveItem.high24h, liveItem.low24h, liveItem.volume);
    }
  }, [currentPairId, setActivePair, updateTicker]);

  const { setBalances, setOpenOrders } = useAccountStore();
  const { isAuthenticated, userId } = useAuthStore();

  // 1. Order book → order form bridge.
  const [orderBookPrice, setOrderBookPrice] = useState<{
    price: number;
    id: number;
  } | null>(null);

  const handlePriceClick = useCallback((price: number) => {
    setOrderBookPrice({ price, id: Date.now() });
  }, []);

  // 2. Order form → chart bridge (for the dashed price line)
  const [orderPreview, setOrderPreview] = useState<{
    price: number;
    side: 'BUY' | 'SELL';
  } | null>(null);

  // 3. Fetch Initial REST Ticker
  useEffect(() => {
    fetch(`${API_BASE}/markets/${currentPairId}/ticker`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Number(data.lastPrice) > 0) {
          const p = Number(data.lastPrice);
          const c = Number(data.change24h);
          const h = Number(data.highPrice);
          const l = Number(data.lowPrice);
          const v = data.quoteVolume
            ? `${Number(data.quoteVolume).toFixed(2)} USDT`
            : data.volume
            ? `${Number(data.volume).toFixed(2)} BTC`
            : undefined;
          updateTicker(p, c, h, l, v);
        } else {
          const item = useMarketStore.getState().markets.find((m) => m.symbol === currentPairId);
          if (item && item.price > 0) {
            updateTicker(item.price, item.change24h, item.high24h, item.low24h, item.volume);
          }
        }
      })
      .catch((err) => {
        console.debug('Initial ticker fetch:', err.message);
        const item = useMarketStore.getState().markets.find((m) => m.symbol === currentPairId);
        if (item && item.price > 0) {
          updateTicker(item.price, item.change24h, item.high24h, item.low24h, item.volume);
        }
      });
  }, [currentPairId, updateTicker]);

  // Initial trades for pair
  useEffect(() => {
    const cleanSym = currentPairId.replace('_', '').replace('-', '').toUpperCase();
    fetch(`https://api.binance.com/api/v3/trades?symbol=${cleanSym}&limit=12`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data: any[]) => {
        if (Array.isArray(data) && data.length > 0) {
          data.slice(-12).reverse().forEach((t) => {
            addTrade({
              id: String(t.id || Math.random()),
              price: parseFloat(t.price),
              size: parseFloat(t.qty),
              time: new Date(t.time || Date.now()).toLocaleTimeString('en-US', { hour12: false }),
              isBuyerMaker: t.isBuyerMaker,
            });
          });
        }
      })
      .catch(() => {});
  }, [currentPairId, addTrade]);

  // 4. Fetch User Data (Balances & Open Orders)
  useEffect(() => {
    if (isAuthenticated && userId) {
      fetchBalances().then(setBalances).catch(console.error);
      fetchOpenOrders().then(setOpenOrders).catch(console.error);
    } else {
      setBalances([]);
      setOpenOrders([]);
    }
  }, [isAuthenticated, userId, setBalances, setOpenOrders]);

  // 5. WebSocket Connections
  useEffect(() => {
    wsService.connect();

    const topicSymbol = currentPairId.replace('_', '-').toUpperCase();

    const tickerSub = wsService.subscribe(
      `/topic/market.${topicSymbol}.ticker`,
      (payload) => {
        const rawPrice = payload.lastPrice ?? payload.price;
        const rawChange = payload.change24h ?? payload.priceChange24h;
        const rawHigh = payload.highPrice ?? payload.high24h;
        const rawLow = payload.lowPrice ?? payload.low24h;
        const rawVol = payload.quoteVolume ?? payload.volume24h ?? payload.volume;

        if (rawPrice !== undefined && rawPrice !== null && Number(rawPrice) > 0) {
          updateTicker(
            Number(rawPrice),
            rawChange !== undefined && rawChange !== null ? Number(rawChange) : null,
            rawHigh !== undefined && rawHigh !== null ? Number(rawHigh) : null,
            rawLow !== undefined && rawLow !== null ? Number(rawLow) : null,
            rawVol ? String(rawVol) : null
          );
        }
      }
    );

    const tradeSub = wsService.subscribe(
      `/topic/market.${topicSymbol}.trades`,
      (payload) => {
        const tradePrice = Number(payload.price);
        const tradeSize = Number(payload.quantity);
        if (Number.isFinite(tradePrice) && tradePrice > 0) {
          addTrade({
            id: payload.id || Math.random().toString(),
            price: tradePrice,
            size: Number.isFinite(tradeSize) ? tradeSize : 0.01,
            time: new Date().toLocaleTimeString('en-US', { hour12: false }),
            isBuyerMaker: payload.side === 'SELL',
          });
        }
      }
    );

    const userOrderSub = wsService.subscribe(`/topic/user.orders`, (payload) => {
      console.log('Live Order Update:', payload);
      if (isAuthenticated && userId) {
        fetchOpenOrders().then(setOpenOrders).catch(console.error);
      }
    });

    const userBalanceSub = wsService.subscribe(`/topic/user.balances`, (payload) => {
      console.log('Live Balance Update:', payload);
      if (isAuthenticated && userId) {
        fetchBalances().then(setBalances).catch(console.error);
      }
    });

    return () => {
      tickerSub?.unsubscribe();
      tradeSub?.unsubscribe();
      userOrderSub?.unsubscribe();
      userBalanceSub?.unsubscribe();
      wsService.disconnect();
    };
  }, [currentPairId, isAuthenticated, userId, updateTicker, addTrade, setBalances, setOpenOrders]);

  return (
    <div className="relative min-h-screen bg-[#f4f5f8] dark:bg-[#0b0e11] text-slate-800 dark:text-zinc-100 flex flex-col font-sans h-screen overflow-hidden transition-colors duration-200">
      {/* Subtle Dot Grid Background */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-15 overflow-hidden">
        <DotGrid
          dotSize={2}
          gap={26}
          baseColor="#18181b"
          activeColor="#3f3f46"
          opacity={0.5}
          proximity={100}
          shockRadius={150}
          shockStrength={1.5}
          glow={0}
        />
      </div>

      {/* Unified Top Navbar */}
      <div className="relative z-30 shrink-0">
        <Navbar />
      </div>

      {/* Market Header */}
      <div className="relative z-20 shrink-0">
        <MarketHeader currentPairId={currentPairId} />
      </div>

      {/* Main Workspace Area (Layered Cards: Sidebar, Chart, OrderBook, OrderForm, BottomPanels) */}
      <div className="relative z-10 flex flex-1 min-h-0">
        <div className="p-2 pr-0 hidden lg:flex">
          <MarketSidebar />
        </div>

        <main className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 flex p-2 gap-2 min-h-0">
            {/* Chart Card */}
            <div className="flex-1 flex flex-col gap-2 min-w-0">
              <div className="flex-1 border border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#161a1e] rounded-xl overflow-hidden flex flex-col shadow-xs">
                <Chart
                  currentPairId={currentPairId}
                  orderPreview={orderPreview}
                />
              </div>
            </div>

            {/* Middle Column: Tabbed Order Book & Trades Card */}
            <div className="w-75 border border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#161a1e] rounded-xl shrink-0 overflow-hidden flex flex-col shadow-xs">
              <OrderBook
                currentPairId={currentPairId}
                onPriceClick={handlePriceClick}
              />
            </div>

            {/* Right Column: Order Form Card */}
            <div className="w-80 border border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#161a1e] rounded-xl shrink-0 overflow-hidden shadow-xs">
              <OrderForm
                currentPairId={currentPairId}
                selectedPrice={orderBookPrice}
                onPreviewChange={setOrderPreview}
              />
            </div>
          </div>

          {/* Bottom Section: Open Orders / Balances Card */}
          <div className="h-48 px-2 pb-2 shrink-0">
            <div className="h-full border border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#161a1e] rounded-xl overflow-hidden shadow-xs">
              <BottomPanels />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}