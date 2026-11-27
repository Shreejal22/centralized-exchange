import { create } from 'zustand';
import type { OrderResponse } from '@/api/orders';
import { useAuthStore } from './useAuthStore';
import { useMarketStore } from './useMarketStore';

export interface Balance {
    asset: string;
    available: number;
    locked: number;
    total: number;
}

export interface Position {
    id: string;
    symbol: string;
    side: 'LONG' | 'SHORT';
    leverage: number;
    size: string;
    entryPrice: number;
    markPrice: number;
    liqPrice: number;
    margin: string;
    pnl: number;
    roe: number;
}

export interface MatchResult {
    matched: boolean;
    filledQty: number;
    remainingQty: number;
    trades: Array<{ price: number; quantity: number }>;
}

interface AccountState {
    balances: Balance[];
    openOrders: OrderResponse[];
    positions: Position[];
    isLoading: boolean;

    setBalances: (balances: Balance[]) => void;
    updateBalance: (updatedBalance: Balance) => void;
    setOpenOrders: (orders: OrderResponse[]) => void;
    addOrder: (order: OrderResponse) => void;
    removeOrder: (orderId: number) => void;
    matchAndSubmitOrder: (order: OrderResponse, baseAsset?: string, quoteAsset?: string) => MatchResult;

    setPositions: (positions: Position[]) => void;
    openPosition: (pos: Position, marginDeducted: number) => void;
    closePosition: (positionId: string) => number;
    updatePositionMarkPrice: (symbol: string, currentPrice: number) => void;

    setLoading: (loading: boolean) => void;
}

const getUserId = () => useAuthStore.getState().userId || 1;

const getInitialPositions = (): Position[] => {
    try {
        const saved = localStorage.getItem(`obsidian_user_positions_${getUserId()}`);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch {}
    return [
        {
            id: 'pos-1',
            symbol: 'BTC-PERP',
            side: 'LONG',
            leverage: 20,
            size: '0.4500 BTC',
            entryPrice: 61850.00,
            markPrice: 62020.01,
            liqPrice: 58900.00,
            margin: '1,391.62 USDT',
            pnl: 76.50,
            roe: 5.50,
        },
        {
            id: 'pos-2',
            symbol: 'ETH-PERP',
            side: 'SHORT',
            leverage: 10,
            size: '4.2000 ETH',
            entryPrice: 1755.00,
            markPrice: 1740.06,
            liqPrice: 1915.00,
            margin: '730.82 USDT',
            pnl: 62.75,
            roe: 8.58,
        }
    ];
};

export const useAccountStore = create<AccountState>((set, get) => ({
    balances: [],
    openOrders: [],
    positions: getInitialPositions(),
    isLoading: false,

    setBalances: (balances) => {
        try {
            localStorage.setItem(`obsidian_user_balances_${getUserId()}`, JSON.stringify(balances));
        } catch {}
        set({ balances });
    },

    updateBalance: (updatedBalance) => set((state) => {
        const existingIndex = state.balances.findIndex(b => b.asset === updatedBalance.asset);
        let newBalances: Balance[];
        if (existingIndex >= 0) {
            newBalances = [...state.balances];
            newBalances[existingIndex] = updatedBalance;
        } else {
            newBalances = [...state.balances, updatedBalance];
        }
        try {
            localStorage.setItem(`obsidian_user_balances_${getUserId()}`, JSON.stringify(newBalances));
        } catch {}
        return { balances: newBalances };
    }),

    setOpenOrders: (openOrders) => {
        try {
            localStorage.setItem(`obsidian_open_orders_${getUserId()}`, JSON.stringify(openOrders));
        } catch {}
        set({ openOrders });
    },

    addOrder: (order) => set((state) => {
        if (order.status === 'NEW' || order.status === 'PARTIALLY_FILLED') {
            const nextOrders = [order, ...state.openOrders];
            try {
                localStorage.setItem(`obsidian_open_orders_${getUserId()}`, JSON.stringify(nextOrders));
            } catch {}
            return { openOrders: nextOrders };
        }
        return state;
    }),

    removeOrder: (orderId) => set((state) => {
        const orderToCancel = state.openOrders.find(o => o.id === orderId);
        let currentBalances = [...state.balances];

        if (orderToCancel) {
            const remaining = Number(orderToCancel.quantity) - (Number(orderToCancel.filledQuantity) || 0);
            if (remaining > 0) {
                const sym = (orderToCancel.symbol || 'BTC_USDT').split('_');
                const baseAsset = sym[0] || 'BTC';
                const quoteAsset = sym[1] || 'USDT';

                if (orderToCancel.side === 'BUY' && orderToCancel.price) {
                    const lockedCost = remaining * Number(orderToCancel.price);
                    const qIdx = currentBalances.findIndex(b => b.asset === quoteAsset);
                    if (qIdx >= 0) {
                        const q = currentBalances[qIdx];
                        const unlockAmt = Math.min(q.locked, lockedCost);
                        currentBalances[qIdx] = {
                            ...q,
                            available: q.available + unlockAmt,
                            locked: Math.max(0, q.locked - unlockAmt),
                        };
                    }
                } else if (orderToCancel.side === 'SELL') {
                    const bIdx = currentBalances.findIndex(b => b.asset === baseAsset);
                    if (bIdx >= 0) {
                        const b = currentBalances[bIdx];
                        const unlockAmt = Math.min(b.locked, remaining);
                        currentBalances[bIdx] = {
                            ...b,
                            available: b.available + unlockAmt,
                            locked: Math.max(0, b.locked - unlockAmt),
                        };
                    }
                }
            }
        }

        const nextOrders = state.openOrders.filter((o) => o.id !== orderId);
        try {
            localStorage.setItem(`obsidian_open_orders_${getUserId()}`, JSON.stringify(nextOrders));
            localStorage.setItem(`obsidian_user_balances_${getUserId()}`, JSON.stringify(currentBalances));
        } catch {}
        return { openOrders: nextOrders, balances: currentBalances };
    }),

    setPositions: (positions) => {
        try {
            localStorage.setItem(`obsidian_user_positions_${getUserId()}`, JSON.stringify(positions));
        } catch {}
        set({ positions });
    },

    openPosition: (pos, marginDeducted) => set((state) => {
        const currentBalances = [...state.balances];
        const usdtIndex = currentBalances.findIndex((b) => b.asset === 'USDT');
        if (usdtIndex >= 0) {
            const usdt = currentBalances[usdtIndex];
            const newAvail = Math.max(0, usdt.available - marginDeducted);
            currentBalances[usdtIndex] = {
                ...usdt,
                available: newAvail,
                total: newAvail + usdt.locked,
            };
        }

        const nextPositions = [pos, ...state.positions];
        try {
            localStorage.setItem(`obsidian_user_positions_${getUserId()}`, JSON.stringify(nextPositions));
            localStorage.setItem(`obsidian_user_balances_${getUserId()}`, JSON.stringify(currentBalances));
        } catch {}

        return { positions: nextPositions, balances: currentBalances };
    }),

    closePosition: (positionId) => {
        const state = get();
        const target = state.positions.find((p) => p.id === positionId);
        if (!target) return 0;

        const marginNum = parseFloat(target.margin.replace(/[^0-9.]/g, '')) || 0;
        const profit = target.pnl || 0;
        const returnAmount = Math.max(0, marginNum + profit);

        // Update USDT balance with principal margin + realized profit/loss
        const currentBalances = [...state.balances];
        const usdtIndex = currentBalances.findIndex((b) => b.asset === 'USDT');
        if (usdtIndex >= 0) {
            const usdt = currentBalances[usdtIndex];
            const newAvail = usdt.available + returnAmount;
            currentBalances[usdtIndex] = {
                ...usdt,
                available: newAvail,
                total: newAvail + usdt.locked,
            };
        } else {
            currentBalances.push({
                asset: 'USDT',
                available: returnAmount,
                locked: 0,
                total: returnAmount,
            });
        }

        const nextPositions = state.positions.filter((p) => p.id !== positionId);
        try {
            localStorage.setItem(`obsidian_user_positions_${getUserId()}`, JSON.stringify(nextPositions));
            localStorage.setItem(`obsidian_user_balances_${getUserId()}`, JSON.stringify(currentBalances));
        } catch {}

        set({ positions: nextPositions, balances: currentBalances });
        return profit;
    },

    updatePositionMarkPrice: (symbol, currentPrice) => set((state) => {
        let changed = false;
        const nextPositions = state.positions.map((p) => {
            const s1 = p.symbol.replace('-', '_').replace('/PERP', '').replace('-PERP', '').toUpperCase();
            const s2 = symbol.replace('-', '_').replace('/PERP', '').replace('-PERP', '').toUpperCase();
            if (s1 === s2 || s1.startsWith(s2) || s2.startsWith(s1)) {
                const sizeNum = parseFloat(p.size) || 0;
                const marginNum = parseFloat(p.margin.replace(/[^0-9.]/g, '')) || 1;
                const priceDiff = p.side === 'LONG' ? (currentPrice - p.entryPrice) : (p.entryPrice - currentPrice);
                const pnl = Number((priceDiff * sizeNum).toFixed(2));
                const roe = Number(((pnl / marginNum) * 100).toFixed(2));
                changed = true;
                return {
                    ...p,
                    markPrice: currentPrice,
                    pnl,
                    roe,
                };
            }
            return p;
        });

        if (changed) {
            return { positions: nextPositions };
        }
        return state;
    }),

    matchAndSubmitOrder: (newOrder, baseAsset = 'BTC', quoteAsset = 'USDT') => {
        const state = get();
        const incomingPrice = Number(newOrder.price);
        const incomingQty = Number(newOrder.quantity);
        const isBuy = newOrder.side === 'BUY';
        const targetSymbol = (newOrder.symbol || 'BTC_USDT').replace('-', '_').toUpperCase();

        let remainingQty = incomingQty;
        const matchedTrades: Array<{ price: number; quantity: number }> = [];

        // 1. Check opposite resting orders in order book
        const oppositeSide = isBuy ? 'SELL' : 'BUY';
        const candidateOrders = state.openOrders.filter((o) => {
            const sym = (o.symbol || '').replace('-', '_').toUpperCase();
            return sym === targetSymbol && o.side === oppositeSide;
        });

        candidateOrders.sort((a, b) => {
            const pa = Number(a.price);
            const pb = Number(b.price);
            return isBuy ? pa - pb : pb - pa;
        });

        const updatedOpenOrders = [...state.openOrders];
        let baseBalanceDelta = 0;
        let quoteBalanceDelta = 0;

        for (const resting of candidateOrders) {
            if (remainingQty <= 0) break;
            const restingPrice = Number(resting.price);
            const isPriceMatch = isBuy 
                ? (incomingPrice >= restingPrice || incomingPrice === restingPrice)
                : (incomingPrice <= restingPrice || incomingPrice === restingPrice);

            if (!isPriceMatch) continue;

            const restingUnfilled = Number(resting.quantity) - (Number(resting.filledQuantity) || 0);
            if (restingUnfilled <= 0) continue;

            const matchQty = Math.min(remainingQty, restingUnfilled);
            const executionPrice = restingPrice;

            matchedTrades.push({ price: executionPrice, quantity: matchQty });
            remainingQty -= matchQty;

            const restingIndex = updatedOpenOrders.findIndex(o => o.id === resting.id);
            if (restingIndex >= 0) {
                const currentFilled = (Number(resting.filledQuantity) || 0) + matchQty;
                if (currentFilled >= Number(resting.quantity) - 1e-9) {
                    updatedOpenOrders.splice(restingIndex, 1);
                } else {
                    updatedOpenOrders[restingIndex] = {
                        ...resting,
                        filledQuantity: currentFilled,
                        status: 'PARTIALLY_FILLED'
                    };
                }
            }

            const cost = matchQty * executionPrice;
            if (isBuy) {
                baseBalanceDelta += matchQty;
                quoteBalanceDelta -= cost;
            } else {
                baseBalanceDelta -= matchQty;
                quoteBalanceDelta += cost;
            }

            try {
                useMarketStore.getState().addTrade({
                    id: String(Date.now() + Math.random()),
                    price: executionPrice,
                    size: matchQty,
                    time: new Date().toLocaleTimeString('en-US', { hour12: false }),
                    isBuyerMaker: !isBuy,
                });
                useMarketStore.getState().updateTicker(executionPrice, null, null, null, null);
            } catch {}
        }

        // 2. If remainingQty > 0 and orderType is MARKET or crossing the market price, execute against market liquidity
        const currentMarket = useMarketStore.getState().markets.find(m => m.symbol === targetSymbol);
        const marketPrice = currentMarket?.price || (incomingPrice > 0 ? incomingPrice : 74420);

        const canFillAgainstMarket = newOrder.orderType === 'MARKET' || (
            incomingPrice > 0 && (isBuy ? incomingPrice >= marketPrice : incomingPrice <= marketPrice)
        );

        if (remainingQty > 0 && canFillAgainstMarket && marketPrice > 0) {
            const execPrice = newOrder.orderType === 'MARKET' ? marketPrice : incomingPrice;
            const matchQty = remainingQty;
            const cost = matchQty * execPrice;

            matchedTrades.push({ price: execPrice, quantity: matchQty });
            remainingQty = 0;

            if (isBuy) {
                baseBalanceDelta += matchQty;
                quoteBalanceDelta -= cost;
            } else {
                baseBalanceDelta -= matchQty;
                quoteBalanceDelta += cost;
            }

            try {
                useMarketStore.getState().addTrade({
                    id: String(Date.now() + Math.random()),
                    price: execPrice,
                    size: matchQty,
                    time: new Date().toLocaleTimeString('en-US', { hour12: false }),
                    isBuyerMaker: !isBuy,
                });
                useMarketStore.getState().updateTicker(execPrice, null, null, null, null);
            } catch {}
        }

        const isFullyFilled = remainingQty <= 1e-9;
        const finalFilledQty = incomingQty - remainingQty;

        // If not fully filled and it's a LIMIT order, add remainder to open orders and lock funds
        if (!isFullyFilled && newOrder.orderType === 'LIMIT') {
            const remainingOrder: OrderResponse = {
                ...newOrder,
                quantity: remainingQty,
                filledQuantity: finalFilledQty,
                status: finalFilledQty > 0 ? 'PARTIALLY_FILLED' : 'NEW',
            };
            updatedOpenOrders.unshift(remainingOrder);

            // Lock funds for resting limit order
            if (isBuy && incomingPrice > 0) {
                quoteBalanceDelta -= (remainingQty * incomingPrice);
            } else if (!isBuy) {
                baseBalanceDelta -= remainingQty;
            }
        }

        // Apply balance updates
        if (baseBalanceDelta !== 0 || quoteBalanceDelta !== 0) {
            const currentBalances = [...state.balances];
            const baseIndex = currentBalances.findIndex(b => b.asset === baseAsset);
            const quoteIndex = currentBalances.findIndex(b => b.asset === quoteAsset);

            if (baseIndex >= 0) {
                const b = currentBalances[baseIndex];
                const newAvail = Math.max(0, b.available + baseBalanceDelta);
                const newLocked = (!isBuy && !isFullyFilled && newOrder.orderType === 'LIMIT')
                    ? b.locked + remainingQty
                    : b.locked;
                currentBalances[baseIndex] = { ...b, available: newAvail, locked: newLocked, total: newAvail + newLocked };
            }
            if (quoteIndex >= 0) {
                const q = currentBalances[quoteIndex];
                const newAvail = Math.max(0, q.available + quoteBalanceDelta);
                const newLocked = (isBuy && !isFullyFilled && newOrder.orderType === 'LIMIT' && incomingPrice > 0)
                    ? q.locked + (remainingQty * incomingPrice)
                    : q.locked;
                currentBalances[quoteIndex] = { ...q, available: newAvail, locked: newLocked, total: newAvail + newLocked };
            }

            try {
                localStorage.setItem(`obsidian_user_balances_${getUserId()}`, JSON.stringify(currentBalances));
            } catch {}
            set({ balances: currentBalances });
        }

        // Save updated open orders
        try {
            localStorage.setItem(`obsidian_open_orders_${getUserId()}`, JSON.stringify(updatedOpenOrders));
        } catch {}
        set({ openOrders: updatedOpenOrders });

        return {
            matched: matchedTrades.length > 0,
            filledQty: finalFilledQty,
            remainingQty: isFullyFilled ? 0 : remainingQty,
            trades: matchedTrades,
        };
    },

    setLoading: (isLoading) => set({ isLoading }),
}));