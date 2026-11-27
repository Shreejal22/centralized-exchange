import { create } from 'zustand';
import type { LiveMarketItem } from '@/api/liveMarkets';
import { useAccountStore } from './useAccountStore';

export interface Trade {
  id: string;
  price: number;
  size: number;
  time: string;
  isBuyerMaker: boolean;
}

interface MarketState {
  lastPrice: number;
  change24h: number;
  high24h: number;
  low24h: number;
  volume24h: string;
  recentTrades: Trade[];
  markets: LiveMarketItem[];
  activePair: string;
  
  setActivePair: (pair: string) => void;
  setMarkets: (markets: LiveMarketItem[]) => void;
  updateTicker: (
    price?: number | null,
    change?: number | null,
    high?: number | null,
    low?: number | null,
    vol?: string | null
  ) => void;
  addTrade: (trade: Trade) => void;
}

export const useMarketStore = create<MarketState>((set, get) => ({
  lastPrice: 74420.00,
  change24h: 0.28,
  high24h: 75560.00,
  low24h: 74050.00,
  volume24h: '1.85B USDT',
  recentTrades: [
    { id: '1', price: 74430.50, size: 0.0234, time: '12:45:10', isBuyerMaker: true },
    { id: '2', price: 74432.00, size: 0.1500, time: '12:45:08', isBuyerMaker: false },
    { id: '3', price: 74428.20, size: 0.0450, time: '12:45:05', isBuyerMaker: true },
  ],
  markets: [],
  activePair: 'BTC_USDT',

  setActivePair: (pair: string) => {
    const item = get().markets.find(m => m.symbol === pair);
    if (item && item.price > 0) {
      set({
        activePair: pair,
        lastPrice: item.price,
        change24h: item.change24h,
        high24h: item.high24h,
        low24h: item.low24h,
        volume24h: item.volume,
      });
    } else {
      set({ activePair: pair, lastPrice: 0 });
    }
  },

  setMarkets: (markets: LiveMarketItem[]) => {
    try {
      markets.forEach((m) => {
        useAccountStore.getState().updatePositionMarkPrice(m.symbol, m.price);
      });
    } catch {}
    set((state) => {
      const active = markets.find(m => m.symbol === state.activePair);
      if (active) {
        return {
          markets,
          lastPrice: active.price,
          change24h: active.change24h,
          high24h: active.high24h,
          low24h: active.low24h,
          volume24h: active.volume,
        };
      }
      return { markets };
    });
  },

  updateTicker: (price?: number | null, change?: number | null, high?: number | null, low?: number | null, vol?: string | null) => set((state) => {
    const validPrice = typeof price === 'number' && Number.isFinite(price) && price > 0 ? price : state.lastPrice;
    const validChange = typeof change === 'number' && Number.isFinite(change) ? change : state.change24h;
    let validHigh = typeof high === 'number' && Number.isFinite(high) && high > 0 ? high : state.high24h;
    let validLow = typeof low === 'number' && Number.isFinite(low) && low > 0 ? low : state.low24h;

    // Adjust high and low dynamically if price moves
    if (validPrice > validHigh) validHigh = validPrice;
    if (validLow === 0 || (validPrice < validLow && validPrice > 0)) validLow = validPrice;

    if (validPrice > 0 && state.activePair) {
      try {
        useAccountStore.getState().updatePositionMarkPrice(state.activePair, validPrice);
      } catch {}
    }

    const validVol = vol && vol !== 'undefined' && vol !== 'null' ? vol : state.volume24h;

    return {
      lastPrice: validPrice,
      change24h: validChange,
      high24h: validHigh,
      low24h: validLow,
      volume24h: validVol,
    };
  }),

  addTrade: (trade) => set((state) => ({
    recentTrades: [trade, ...state.recentTrades].slice(0, 50)
  })),
}));