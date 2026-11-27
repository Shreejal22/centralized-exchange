import { useEffect, useState } from 'react';
import { useMarketStore } from '@/store/useMarketStore';

export interface LiveMarketItem {
  symbol: string;
  base: string;
  quote: string;
  display: string;
  name: string;
  perpDisplay: string;
  maxLeverage: number;
  icon: string;
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  rawVolume: number;
  volume: string;
  marketCap: number;
  marketCapFormatted: string;
  fundingRate: number;
  fundingRateFormatted: string;
  executable: boolean;
  lastUpdated?: number;
}

export interface LiveKline {
  time: number; // Unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface PlatformStats {
  globalVolume24h: string;
  rawGlobalVolume: number;
  assetsListed: string;
  executionSpeed: string;
  timestamp?: number;
}

export async function fetchLiveDepth(
  symbol: string,
  limit: number = 20
): Promise<{ bids: { price: string; size: string }[]; asks: { price: string; size: string }[]; sequence: number }> {
  try {
    const res = await fetch(`/api/live/depth?symbol=${encodeURIComponent(symbol)}&limit=${limit}`);
    if (res.ok) return await res.json();
  } catch (_) {}

  // Direct Binance Fallback
  try {
    const cleanSym = symbol.replace('_', '').replace('-', '').toUpperCase();
    const direct = await fetch(`https://api.binance.com/api/v3/depth?symbol=${cleanSym}&limit=${limit}`);
    if (!direct.ok) throw new Error(`Binance depth failed ${direct.status}`);
    const data = await direct.json();
    return {
      sequence: data.lastUpdateId || Date.now(),
      bids: (data.bids || []).map((b: [string, string]) => ({ price: b[0], size: b[1] })),
      asks: (data.asks || []).map((a: [string, string]) => ({ price: a[0], size: a[1] })),
    };
  } catch (err) {
    console.warn('Live depth fetch fallback error:', err);
    return { sequence: Date.now(), bids: [], asks: [] };
  }
}

export async function fetchLiveMarkets(): Promise<LiveMarketItem[]> {
  try {
    const res = await fetch('/api/live/markets');
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('Falling back or server API error:', err);
    // Return empty array on critical error so caller can fallback to cached
    return [];
  }
}

export async function fetchLiveKlines(
  symbol: string,
  interval: string = '1h',
  limit: number = 100
): Promise<LiveKline[]> {
  try {
    const res = await fetch(
      `/api/live/klines?symbol=${encodeURIComponent(symbol)}&interval=${interval}&limit=${limit}`
    );
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('Failed to fetch klines from server route, trying direct Binance fallback:', err);
    try {
      const cleanSym = symbol.replace('_', '').replace('-', '').toUpperCase();
      const direct = await fetch(
        `https://api.binance.com/api/v3/klines?symbol=${cleanSym}&interval=${interval}&limit=${limit}`
      );
      if (!direct.ok) throw new Error(`Binance direct failed ${direct.status}`);
      const data = await direct.json();
      return data.map((c: any[]) => ({
        time: Math.floor(c[0] / 1000),
        open: parseFloat(c[1]),
        high: parseFloat(c[2]),
        low: parseFloat(c[3]),
        close: parseFloat(c[4]),
        volume: parseFloat(c[5]),
      }));
    } catch (fallbackErr) {
      console.error('All klines fetch attempts failed:', fallbackErr);
      return [];
    }
  }
}

export async function fetchPlatformStats(): Promise<PlatformStats> {
  try {
    const res = await fetch('/api/live/stats');
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('Failed to fetch live platform stats, using default baseline:', err);
    return {
      globalVolume24h: '$81.82B',
      rawGlobalVolume: 81820000000,
      assetsListed: '20+',
      executionSpeed: '< 10ms',
    };
  }
}

/**
 * React hook to poll live markets every intervalMs (defaults to 15,000ms / 15s)
 */
export function useLiveMarkets(pollIntervalMs: number = 15000) {
  const { setMarkets, markets } = useMarketStore();
  const [loading, setLoading] = useState(markets.length === 0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const data = await fetchLiveMarkets();
        if (isMounted && data && data.length > 0) {
          setMarkets(data);
          setError(null);
        }
      } catch (err: any) {
        if (isMounted) setError(err?.message || 'Failed to load live markets');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    load();
    const interval = setInterval(load, Math.max(10000, pollIntervalMs));

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [pollIntervalMs, setMarkets]);

  return { markets, loading, error };
}

/**
 * React hook to fetch and poll live platform stats
 */
export function usePlatformStats(pollIntervalMs: number = 30000) {
  const [stats, setStats] = useState<PlatformStats>({
    globalVolume24h: '$81.82B',
    rawGlobalVolume: 81820000000,
    assetsListed: '20+',
    executionSpeed: '< 10ms',
  });

  useEffect(() => {
    let isMounted = true;

    async function load() {
      const res = await fetchPlatformStats();
      if (isMounted && res) {
        setStats(res);
      }
    }

    load();
    const interval = setInterval(load, pollIntervalMs);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [pollIntervalMs]);

  return stats;
}
