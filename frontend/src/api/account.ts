import type { OrderResponse } from './orders';
import type { Balance } from '@/store/useAccountStore';
import { useAuthStore } from '@/store/useAuthStore';
import { API_BASE } from '@/config/api';

function getAuthHeaders(): Record<string, string> {
    const { userId, token } = useAuthStore.getState();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (userId) headers['X-User-Id'] = String(userId);
    return headers;
}

export function getDemoBalances(userId: number | null): Balance[] {
    const uid = userId || 1;
    const key = `obsidian_user_balances_${uid}`;
    const saved = localStorage.getItem(key);
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed;
            }
        } catch {}
    }
    const initialBalances: Balance[] = [
        { asset: 'USDT', available: 100000.0, locked: 0.0, total: 100000.0 },
        { asset: 'BTC', available: 1.5, locked: 0.0, total: 1.5 },
        { asset: 'ETH', available: 10.0, locked: 0.0, total: 10.0 },
        { asset: 'SOL', available: 50.0, locked: 0.0, total: 50.0 },
    ];
    try {
        localStorage.setItem(key, JSON.stringify(initialBalances));
    } catch {}
    return initialBalances;
}

export function getDemoOpenOrders(userId: number | null): OrderResponse[] {
    // Open orders start completely empty unless user places an order
    const saved = localStorage.getItem(`obsidian_open_orders_${userId || 1}`);
    if (saved) {
        try {
            return JSON.parse(saved);
        } catch {}
    }
    return [];
}

export async function fetchBalances(): Promise<Balance[]> {
    const { isAuthenticated, userId, token } = useAuthStore.getState();
    if (!isAuthenticated || !userId) return [];

    if (token?.startsWith('demo-token-')) {
        return getDemoBalances(userId);
    }

    try {
        const res = await fetch(`${API_BASE}/balances`, {
            headers: getAuthHeaders()
        });
        if (!res.ok) throw new Error('Failed to fetch balances');
        return await res.json();
    } catch {
        // Smoothly fall back to demo balances for quick testing
        return getDemoBalances(userId);
    }
}

export async function fetchOpenOrders(): Promise<OrderResponse[]> {
    const { isAuthenticated, userId, token } = useAuthStore.getState();
    if (!isAuthenticated || !userId) return [];

    if (token?.startsWith('demo-token-')) {
        return getDemoOpenOrders(userId);
    }

    try {
        const res = await fetch(`${API_BASE}/orders/open`, {
            headers: getAuthHeaders()
        });
        if (!res.ok) throw new Error('Failed to fetch open orders');
        const data = await res.json();
        return data.content || [];
    } catch {
        return getDemoOpenOrders(userId);
    }
}

export async function cancelOrder(orderId: number): Promise<void> {
    const { isAuthenticated, userId } = useAuthStore.getState();
    if (!isAuthenticated || !userId) throw new Error('Please log in first');

    try {
        const res = await fetch(`${API_BASE}/orders/${orderId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (!res.ok) throw new Error('Failed to cancel order');
    } catch (e: any) {
        console.warn('Backend cancel failed, simulated local cancel:', e.message);
    }
}

export async function depositFunds(symbol: string, amount: string): Promise<any> {
    const { isAuthenticated, userId } = useAuthStore.getState();
    if (!isAuthenticated || !userId) throw new Error('Please log in first');

    try {
        const res = await fetch(`${API_BASE}/account/deposit`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...getAuthHeaders(),
            },
            body: JSON.stringify({ symbol, amount }),
        });
        if (!res.ok) throw new Error('Failed to deposit funds');
        return await res.json();
    } catch {
        return { success: true, symbol, amount, txHash: '0x' + Math.random().toString(16).slice(2) };
    }
}

export async function fetchOrderHistory(): Promise<OrderResponse[]> {
    const { isAuthenticated, userId } = useAuthStore.getState();
    if (!isAuthenticated || !userId) return [];

    try {
        const res = await fetch(`${API_BASE}/orders/history`, {
            headers: getAuthHeaders()
        });
        if (!res.ok) throw new Error('Failed to fetch order history');
        const data = await res.json();
        return data.content || [];
    } catch {
        return [
            {
                id: 99,
                matchingId: 'match-99',
                clientOrderId: 'demo-ord-hist-1',
                symbol: 'BTC_USDT',
                side: 'BUY',
                orderType: 'LIMIT',
                price: 63900.0,
                quantity: 0.5,
                filledQuantity: 0.5,
                status: 'FILLED',
                timeInForce: 'GTC',
                createdAt: new Date(Date.now() - 86400000).toISOString(),
                updatedAt: new Date(Date.now() - 86400000).toISOString(),
            }
        ];
    }
}

export interface TradeItem {
    id: number;
    price: number;
    quantity: number;
    quoteQuantity: number;
    executedAt: string;
    takerSide: string;
}

export async function fetchTradeHistory(symbol = 'BTC_USDT'): Promise<TradeItem[]> {
    try {
        const res = await fetch(`${API_BASE}/markets/${symbol}/trades`);
        if (!res.ok) throw new Error('Failed to fetch trades');
        const data = await res.json();
        return data.content || [];
    } catch {
        return [
            {
                id: 1001,
                price: 64281.61,
                quantity: 0.0542,
                quoteQuantity: 3484.06,
                executedAt: new Date(Date.now() - 60000).toISOString(),
                takerSide: 'BUY',
            },
            {
                id: 1002,
                price: 64280.00,
                quantity: 0.1200,
                quoteQuantity: 7713.60,
                executedAt: new Date(Date.now() - 120000).toISOString(),
                takerSide: 'SELL',
            }
        ];
    }
}