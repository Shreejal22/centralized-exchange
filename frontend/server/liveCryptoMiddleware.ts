import type { Plugin, Connect } from 'vite';

interface CachedEntry<T> {
  data: T;
  timestamp: number;
}

let marketsCache: CachedEntry<any> | null = null;
const klinesCache = new Map<string, CachedEntry<any>>();
let statsCache: CachedEntry<any> | null = null;

const CACHE_TTL_MARKETS = 10 * 1000; // 10 seconds
const CACHE_TTL_KLINES = 15 * 1000; // 15 seconds
const CACHE_TTL_STATS = 30 * 1000; // 30 seconds

const PAIRS_CONFIG = [
  { symbol: 'BTC_USDT', base: 'BTC', quote: 'USDT', display: 'BTC/USDT', name: 'Bitcoin', binance: 'BTCUSDT', cgId: 'bitcoin', perp: 'BTC-PERP', lev: 50, icon: '₿', defaultPrice: 74420 },
  { symbol: 'ETH_USDT', base: 'ETH', quote: 'USDT', display: 'ETH/USDT', name: 'Ethereum', binance: 'ETHUSDT', cgId: 'ethereum', perp: 'ETH-PERP', lev: 50, icon: 'Ξ', defaultPrice: 2640 },
  { symbol: 'SOL_USDT', base: 'SOL', quote: 'USDT', display: 'SOL/USDT', name: 'Solana', binance: 'SOLUSDT', cgId: 'solana', perp: 'SOL-PERP', lev: 50, icon: '◎', defaultPrice: 182 },
  { symbol: 'BNB_USDT', base: 'BNB', quote: 'USDT', display: 'BNB/USDT', name: 'BNB', binance: 'BNBUSDT', cgId: 'binancecoin', perp: 'BNB-PERP', lev: 50, icon: '◆', defaultPrice: 590 },
  { symbol: 'XRP_USDT', base: 'XRP', quote: 'USDT', display: 'XRP/USDT', name: 'XRP', binance: 'XRPUSDT', cgId: 'ripple', perp: 'XRP-PERP', lev: 25, icon: '✕', defaultPrice: 0.55 },
  { symbol: 'DOGE_USDT', base: 'DOGE', quote: 'USDT', display: 'DOGE/USDT', name: 'Dogecoin', binance: 'DOGEUSDT', cgId: 'dogecoin', perp: 'DOGE-PERP', lev: 20, icon: 'Ð', defaultPrice: 0.165 },
  { symbol: 'ADA_USDT', base: 'ADA', quote: 'USDT', display: 'ADA/USDT', name: 'Cardano', binance: 'ADAUSDT', cgId: 'cardano', perp: 'ADA-PERP', lev: 25, icon: '₳', defaultPrice: 0.368 },
  { symbol: 'AVAX_USDT', base: 'AVAX', quote: 'USDT', display: 'AVAX/USDT', name: 'Avalanche', binance: 'AVAXUSDT', cgId: 'avalanche-2', perp: 'AVAX-PERP', lev: 25, icon: '▲', defaultPrice: 27.4 },
  { symbol: 'LINK_USDT', base: 'LINK', quote: 'USDT', display: 'LINK/USDT', name: 'Chainlink', binance: 'LINKUSDT', cgId: 'chainlink', perp: 'LINK-PERP', lev: 25, icon: '⬡', defaultPrice: 11.85 },
  { symbol: 'SUI_USDT', base: 'SUI', quote: 'USDT', display: 'SUI/USDT', name: 'Sui', binance: 'SUIUSDT', cgId: 'sui', perp: 'SUI-PERP', lev: 20, icon: '💧', defaultPrice: 2.18 },
  { symbol: 'NEAR_USDT', base: 'NEAR', quote: 'USDT', display: 'NEAR/USDT', name: 'NEAR Protocol', binance: 'NEARUSDT', cgId: 'near', perp: 'NEAR-PERP', lev: 20, icon: 'Ⓝ', defaultPrice: 4.82 },
  { symbol: 'DOT_USDT', base: 'DOT', quote: 'USDT', display: 'DOT/USDT', name: 'Polkadot', binance: 'DOTUSDT', cgId: 'polkadot', perp: 'DOT-PERP', lev: 20, icon: '●', defaultPrice: 4.25 },
  { symbol: 'POL_USDT', base: 'POL', quote: 'USDT', display: 'POL/USDT', name: 'Polygon', binance: 'POLUSDT', cgId: 'polygon-ecosystem-token', perp: 'POL-PERP', lev: 20, icon: '⬟', defaultPrice: 0.38 },
  { symbol: 'ARB_USDT', base: 'ARB', quote: 'USDT', display: 'ARB/USDT', name: 'Arbitrum', binance: 'ARBUSDT', cgId: 'arbitrum', perp: 'ARB-PERP', lev: 20, icon: '◈', defaultPrice: 0.54 },
  { symbol: 'OP_USDT', base: 'OP', quote: 'USDT', display: 'OP/USDT', name: 'Optimism', binance: 'OPUSDT', cgId: 'optimism', perp: 'OP-PERP', lev: 20, icon: '🔴', defaultPrice: 1.62 },
  { symbol: 'PEPE_USDT', base: 'PEPE', quote: 'USDT', display: 'PEPE/USDT', name: 'Pepe', binance: 'PEPEUSDT', cgId: 'pepe', perp: 'PEPE-PERP', lev: 15, icon: '🐸', defaultPrice: 0.0000098 },
  { symbol: 'SHIB_USDT', base: 'SHIB', quote: 'USDT', display: 'SHIB/USDT', name: 'Shiba Inu', binance: 'SHIBUSDT', cgId: 'shiba-inu', perp: 'SHIB-PERP', lev: 15, icon: '🐕', defaultPrice: 0.0000185 },
  { symbol: 'LTC_USDT', base: 'LTC', quote: 'USDT', display: 'LTC/USDT', name: 'Litecoin', binance: 'LTCUSDT', cgId: 'litecoin', perp: 'LTC-PERP', lev: 25, icon: 'Ł', defaultPrice: 69.8 },
  { symbol: 'ATOM_USDT', base: 'ATOM', quote: 'USDT', display: 'ATOM/USDT', name: 'Cosmos', binance: 'ATOMUSDT', cgId: 'cosmos', perp: 'ATOM-PERP', lev: 20, icon: '⚛', defaultPrice: 4.65 },
  { symbol: 'APT_USDT', base: 'APT', quote: 'USDT', display: 'APT/USDT', name: 'Aptos', binance: 'APTUSDT', cgId: 'aptos', perp: 'APT-PERP', lev: 20, icon: '▲', defaultPrice: 9.35 },
];

function formatNumber(num: number): string {
  if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
  if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
  if (num >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
  return `$${num.toFixed(2)}`;
}

function formatVolume(num: number): string {
  if (num >= 1e9) return `${(num / 1e9).toFixed(2)}B USDT`;
  if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M USDT`;
  if (num >= 1e3) return `${(num / 1e3).toFixed(2)}K USDT`;
  return `${num.toFixed(2)} USDT`;
}

// Fetch live markets data combining Binance and CoinGecko
async function fetchLiveMarkets() {
  const now = Date.now();
  if (marketsCache && now - marketsCache.timestamp < CACHE_TTL_MARKETS) {
    return marketsCache.data;
  }

  const binanceSymbols = PAIRS_CONFIG.map((p) => p.binance);
  const cgIds = PAIRS_CONFIG.map((p) => p.cgId).join(',');

  const [binanceResult, coingeckoResult] = await Promise.allSettled([
    fetch(
      `https://api.binance.com/api/v3/ticker/24hr?symbols=${encodeURIComponent(
        JSON.stringify(binanceSymbols)
      )}`
    ).then((r) => (r.ok ? r.json() : null)),
    fetch(
      `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${cgIds}&sparkline=false`
    ).then((r) => (r.ok ? r.json() : null)),
  ]);

  const binanceMap = new Map<string, any>();
  if (binanceResult.status === 'fulfilled' && Array.isArray(binanceResult.value)) {
    for (const item of binanceResult.value) {
      binanceMap.set(item.symbol, item);
    }
  }

  const cgMap = new Map<string, any>();
  if (coingeckoResult.status === 'fulfilled' && Array.isArray(coingeckoResult.value)) {
    for (const item of coingeckoResult.value) {
      cgMap.set(item.id, item);
    }
  }

  const result = PAIRS_CONFIG.map((cfg) => {
    const b = binanceMap.get(cfg.binance);
    const c = cgMap.get(cfg.cgId);

    const price = b?.lastPrice ? parseFloat(b.lastPrice) : c?.current_price ?? cfg.defaultPrice;
    const change24h = b?.priceChangePercent ? parseFloat(b.priceChangePercent) : c?.price_change_percentage_24h ?? 0;
    const high24h = b?.highPrice ? parseFloat(b.highPrice) : c?.high_24h ?? price * 1.03;
    const low24h = b?.lowPrice ? parseFloat(b.lowPrice) : c?.low_24h ?? price * 0.97;
    const rawVolume = b?.quoteVolume ? parseFloat(b.quoteVolume) : c?.total_volume ?? 50000000;
    const marketCap = c?.market_cap ?? (price * (cfg.symbol === 'BTC_USDT' ? 19700000 : 120000000));
    
    // Deterministic simulated funding rate between +0.0080% and +0.0120%
    const seed = cfg.symbol.charCodeAt(0) + cfg.symbol.charCodeAt(1);
    const fundingRate = 0.01 + ((seed % 7) - 3) * 0.0005;
    const fundingRateFormatted = `${fundingRate >= 0 ? '+' : ''}${fundingRate.toFixed(4)}%`;

    return {
      symbol: cfg.symbol,
      base: cfg.base,
      quote: cfg.quote,
      display: cfg.display,
      name: cfg.name,
      perpDisplay: cfg.perp,
      maxLeverage: cfg.lev,
      icon: cfg.icon,
      price,
      change24h,
      high24h,
      low24h,
      rawVolume,
      volume: formatVolume(rawVolume),
      marketCap,
      marketCapFormatted: formatNumber(marketCap),
      fundingRate,
      fundingRateFormatted,
      executable: true,
      lastUpdated: now,
    };
  });

  marketsCache = { data: result, timestamp: now };
  return result;
}

// Fetch historical klines for lightweight-charts
async function fetchLiveKlines(symbol: string, interval: string = '1h', limit: number = 100) {
  const normSymbol = (symbol || 'BTC_USDT').replace('_', '').replace('-', '').toUpperCase();
  const cacheKey = `${normSymbol}_${interval}_${limit}`;
  const now = Date.now();

  if (klinesCache.has(cacheKey)) {
    const entry = klinesCache.get(cacheKey)!;
    if (now - entry.timestamp < CACHE_TTL_KLINES) {
      return entry.data;
    }
  }

  try {
    const res = await fetch(
      `https://api.binance.com/api/v3/klines?symbol=${normSymbol}&interval=${interval}&limit=${limit}`
    );
    if (!res.ok) throw new Error(`Binance klines failed with status ${res.status}`);
    const rawData = (await res.json()) as any[];

    const candles = rawData.map((c: any[]) => ({
      time: Math.floor(c[0] / 1000), // UTC unix timestamp in seconds
      open: parseFloat(c[1]),
      high: parseFloat(c[2]),
      low: parseFloat(c[3]),
      close: parseFloat(c[4]),
      volume: parseFloat(c[5]),
    }));

    klinesCache.set(cacheKey, { data: candles, timestamp: now });
    return candles;
  } catch (err: any) {
    console.error('Error fetching live klines:', err.message);
    // Return cached if available even if stale
    if (klinesCache.has(cacheKey)) {
      return klinesCache.get(cacheKey)!.data;
    }
    throw err;
  }
}

// Fetch live depth / orderbook for a trading pair
async function fetchLiveDepth(symbol: string, limit: number = 20) {
  const normSymbol = (symbol || 'BTC_USDT').replace('_', '').replace('-', '').toUpperCase();
  try {
    const res = await fetch(`https://api.binance.com/api/v3/depth?symbol=${normSymbol}&limit=${limit}`);
    if (!res.ok) throw new Error(`Binance depth failed with status ${res.status}`);
    const data = (await res.json()) as any;
    return {
      symbol,
      sequence: data.lastUpdateId || Date.now(),
      bids: (data.bids || []).map((b: [string, string]) => ({ price: b[0], size: b[1] })),
      asks: (data.asks || []).map((a: [string, string]) => ({ price: a[0], size: a[1] })),
      bestBid: data.bids?.[0]?.[0] || null,
      bestAsk: data.asks?.[0]?.[0] || null,
    };
  } catch (err: any) {
    console.error('Error fetching live depth:', err.message);
    throw err;
  }
}

// Fetch live platform stats
async function fetchPlatformStats() {
  const now = Date.now();
  if (statsCache && now - statsCache.timestamp < CACHE_TTL_STATS) {
    return statsCache.data;
  }

  let totalVolumeUsd = 81820000000; // $81.82B
  try {
    const res = await fetch('https://api.coingecko.com/api/v3/global');
    if (res.ok) {
      const data = (await res.json()) as any;
      if (data?.data?.total_volume?.usd) {
        totalVolumeUsd = data.data.total_volume.usd;
      }
    }
  } catch (err: any) {
    console.warn('CoinGecko global stats failed, using fallback aggregation:', err.message);
  }

  const result = {
    globalVolume24h: formatNumber(totalVolumeUsd),
    rawGlobalVolume: totalVolumeUsd,
    assetsListed: '20+',
    executionSpeed: '< 10ms',
    timestamp: now,
  };

  statsCache = { data: result, timestamp: now };
  return result;
}

export function liveCryptoApiPlugin(): Plugin {
  const handleRequest: Connect.NextHandleFunction = (req: any, res: any, next: any) => {
    (async () => {
    const url = req.url || '';

    if (url.startsWith('/api/live/markets')) {
      try {
        const data = await fetchLiveMarkets();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.end(JSON.stringify(data));
      } catch (err: any) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }

    if (url.startsWith('/api/live/klines')) {
      try {
        const parsedUrl = new URL(url, 'http://localhost');
        const symbol = parsedUrl.searchParams.get('symbol') || 'BTC_USDT';
        const interval = parsedUrl.searchParams.get('interval') || '1h';
        const limit = parseInt(parsedUrl.searchParams.get('limit') || '100', 10);

        const data = await fetchLiveKlines(symbol, interval, limit);
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.end(JSON.stringify(data));
      } catch (err: any) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }

    if (url.startsWith('/api/live/depth')) {
      try {
        const parsedUrl = new URL(url, 'http://localhost');
        const symbol = parsedUrl.searchParams.get('symbol') || 'BTC_USDT';
        const limit = parseInt(parsedUrl.searchParams.get('limit') || '20', 10);

        const data = await fetchLiveDepth(symbol, limit);
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.end(JSON.stringify(data));
      } catch (err: any) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }

    if (url.startsWith('/api/live/stats')) {
      try {
        const data = await fetchPlatformStats();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.end(JSON.stringify(data));
      } catch (err: any) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }

    next();
    })().catch(next);
  };

  return {
    name: 'live-crypto-api-plugin',
    configureServer(server) {
      server.middlewares.use(handleRequest);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleRequest);
    },
  };
}
