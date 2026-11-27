import { useEffect, useRef, useState } from 'react';
import { wsService } from '@/lib/websocket';
import type { RawLevel } from '@/lib/aggregation';
import { API_BASE } from '@/config/api';
import { fetchLiveDepth } from '@/api/liveMarkets';
import { SUPPORTED_PAIRS } from '@/config/pairs';
import { useMarketStore } from '@/store/useMarketStore';

interface BackendLevel {
  price: string;
  size: string;
}

interface BackendSnapshot {
  symbol: string;
  sequence: number;
  bids: BackendLevel[];
  asks: BackendLevel[];
  bestBid: string | null;
  bestAsk: string | null;
}

export interface OrderBookState {
  bids: RawLevel[];
  asks: RawLevel[];
  connected: boolean;
  lastSequence: number;
  /** true while we're still on the mock fallback */
  isMock: boolean;
}

function toLevels(raw: BackendLevel[]): RawLevel[] {
  if (!raw) return [];
  return raw
    .map((l) => ({ price: Number(l.price), size: Number(l.size) }))
    .filter(
      (l) =>
        Number.isFinite(l.price) &&
        Number.isFinite(l.size) &&
        l.size > 0
    );
}

/** Realistic fallback book centered around the pair's actual price */
function mockBook(mid: number): { bids: RawLevel[]; asks: RawLevel[] } {
  const bids: RawLevel[] = [];
  const asks: RawLevel[] = [];
  const priceStep = mid > 1000 ? 2 : mid > 50 ? 0.2 : mid > 1 ? 0.01 : 0.0001;

  for (let i = 0; i < 20; i++) {
    const offset = (i + 1) * priceStep + (Math.random() * priceStep * 0.5);
    const size = Math.round((0.05 + Math.random() * 2.5) * 1e4) / 1e4;
    const bidPrice = Math.max(0.00000001, mid - offset);
    const askPrice = mid + offset;
    bids.push({ price: Number(bidPrice.toFixed(4)), size });
    asks.push({ price: Number(askPrice.toFixed(4)), size });
  }
  return { bids, asks };
}

export function useOrderBookData(currentPairId: string): OrderBookState {
  const getMidPrice = () => {
    const liveItem = useMarketStore.getState().markets.find(m => m.symbol === currentPairId);
    if (liveItem && liveItem.price > 0) return liveItem.price;
    const pairConfig = SUPPORTED_PAIRS[currentPairId];
    if (pairConfig && pairConfig.defaultPrice > 0) return pairConfig.defaultPrice;
    return 2640.0;
  };

  const [state, setState] = useState<OrderBookState>(() => {
    const m = mockBook(getMidPrice());
    return {
      bids: m.bids,
      asks: m.asks,
      connected: false,
      lastSequence: 0,
      isMock: true,
    };
  });

  const lastSeqRef = useRef(0);
  const isReconcilingRef = useRef(false);
  const hasLiveBackendFeedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const topicSymbol = currentPairId.replace('_', '-').toUpperCase();
    lastSeqRef.current = 0;
    hasLiveBackendFeedRef.current = false;

    // Reset initial mock book centered around this pair's price immediately
    const initialMid = getMidPrice();
    const initialM = mockBook(initialMid);
    setState({
      bids: initialM.bids,
      asks: initialM.asks,
      connected: true,
      lastSequence: 0,
      isMock: true,
    });

    const fetchSnapshot = async () => {
      try {
        const r = await fetch(`${API_BASE}/market/${currentPairId}/orderbook?depth=50`);
        if (!r.ok) throw new Error(String(r.status));
        const snap: BackendSnapshot = await r.json();
        if (cancelled) return;

        const backendBids = toLevels(snap.bids);
        const backendAsks = toLevels(snap.asks);

        // If backend has real order depth for this pair (e.g. BTC_USDT), use it
        if (backendBids.length > 0 || backendAsks.length > 0) {
          hasLiveBackendFeedRef.current = true;
          lastSeqRef.current = snap.sequence;
          setState({
            bids: backendBids,
            asks: backendAsks,
            connected: true,
            lastSequence: snap.sequence,
            isMock: false,
          });
          return;
        }
      } catch (err: any) {
        // Backend not available or returned empty
      }

      // If backend depth was empty or failed (e.g. non-BTC pairs in local engine), fetch real live depth
      try {
        const liveDepth = await fetchLiveDepth(currentPairId, 25);
        if (cancelled) return;

        const liveBids = toLevels(liveDepth.bids);
        const liveAsks = toLevels(liveDepth.asks);

        if (liveBids.length > 0 || liveAsks.length > 0) {
          setState({
            bids: liveBids,
            asks: liveAsks,
            connected: true,
            lastSequence: liveDepth.sequence,
            isMock: false,
          });
          return;
        }
      } catch (_) {}

      // Fallback to pair-centered mock book
      if (!cancelled) {
        const fallback = mockBook(getMidPrice());
        setState({
          bids: fallback.bids,
          asks: fallback.asks,
          connected: true,
          lastSequence: Date.now(),
          isMock: true,
        });
      }
    };

    // 1) Initial snapshot via REST
    fetchSnapshot();

    // 2) Live pushes via STOMP WebSocket
    const handleSnapshot = (payload: BackendSnapshot) => {
      if (cancelled || isReconcilingRef.current) return;

      const levelsBids = toLevels(payload.bids);
      const levelsAsks = toLevels(payload.asks);

      if (levelsBids.length === 0 && levelsAsks.length === 0) return;

      hasLiveBackendFeedRef.current = true;

      // Ignore stale snapshots
      if (payload.sequence <= lastSeqRef.current) return;

      lastSeqRef.current = payload.sequence;
      setState((prev) => {
        // If incoming snapshot has fewer than 3 levels while previous had depth, retain previous to prevent flicker
        if (levelsBids.length < 3 && prev.bids.length >= 3) {
          return { ...prev, lastSequence: payload.sequence };
        }
        return {
          bids: levelsBids,
          asks: levelsAsks,
          connected: true,
          lastSequence: payload.sequence,
          isMock: false,
        };
      });
    };

    const sub1 = wsService.subscribe(`/topic/market.${topicSymbol}.orderBook`, handleSnapshot);
    const sub2 = wsService.subscribe(`/topic/market.${topicSymbol}.orderbook`, handleSnapshot);

    // 3) Periodic live depth refresh for pairs without continuous backend WebSocket push
    const depthInterval = setInterval(async () => {
      if (cancelled || hasLiveBackendFeedRef.current) return;
      try {
        const liveDepth = await fetchLiveDepth(currentPairId, 25);
        if (cancelled || hasLiveBackendFeedRef.current) return;
        const b = toLevels(liveDepth.bids);
        const a = toLevels(liveDepth.asks);
        if (b.length > 0 || a.length > 0) {
          setState({
            bids: b,
            asks: a,
            connected: true,
            lastSequence: liveDepth.sequence,
            isMock: false,
          });
        }
      } catch (_) {}
    }, 4000);

    return () => {
      cancelled = true;
      clearInterval(depthInterval);
      sub1?.unsubscribe();
      sub2?.unsubscribe();
    };
  }, [currentPairId]);

  return state;
}