import { useState, useEffect } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useAccountStore } from '@/store/useAccountStore';
import { useAuthStore } from '@/store/useAuthStore';
import { cancelOrder, fetchOrderHistory, fetchTradeHistory, type TradeItem } from '@/api/account';
import type { OrderResponse } from '@/api/orders';
import { XCircle } from 'lucide-react';
import { CryptoLogo } from '@/components/common/CryptoLogo';

type Tab = 'POSITIONS' | 'OPEN_ORDERS' | 'ORDER_HISTORY' | 'TRADE_HISTORY' | 'BALANCES';

export function BottomPanels() {
    const [searchParams] = useSearchParams();
    const location = useLocation();
    const isFutures = searchParams.get('type') === 'futures' || location.pathname.startsWith('/futures');

    const [activeTab, setActiveTab] = useState<Tab>(isFutures ? 'POSITIONS' : 'OPEN_ORDERS');
    const { openOrders, balances, removeOrder, positions, closePosition } = useAccountStore();
    const { isAuthenticated } = useAuthStore();
    const [orderHistory, setOrderHistory] = useState<OrderResponse[]>([]);
    const [tradeHistory, setTradeHistory] = useState<TradeItem[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isFutures) {
            setActiveTab('POSITIONS');
        } else if (activeTab === 'POSITIONS') {
            setActiveTab('OPEN_ORDERS');
        }
    }, [isFutures]);

    const handleClosePosition = (id: string) => {
        closePosition(id);
    };

    useEffect(() => {
        if (activeTab === 'ORDER_HISTORY') {
            setLoading(true);
            fetchOrderHistory()
                .then(setOrderHistory)
                .catch(console.error)
                .finally(() => setLoading(false));
        } else if (activeTab === 'TRADE_HISTORY') {
            setLoading(true);
            fetchTradeHistory()
                .then(setTradeHistory)
                .catch(console.error)
                .finally(() => setLoading(false));
        }
    }, [activeTab]);

    const handleCancel = async (orderId: number) => {
        try {
            await cancelOrder(orderId);
            removeOrder(orderId);
        } catch {
            removeOrder(orderId);
        }
    };

    return (
        <div className="flex flex-col h-full bg-white dark:bg-[#161a1e] rounded-xl text-slate-800 dark:text-zinc-100 transition-colors duration-200">
            {/* Tabs */}
            <div className="flex border-b border-slate-200 dark:border-[#2b3139] px-4 gap-6 text-xs uppercase tracking-wider font-bold bg-slate-50/50 dark:bg-[#161a1e] shrink-0">
                <button
                    onClick={() => setActiveTab('POSITIONS')}
                    className={`py-2.5 transition-colors cursor-pointer flex items-center gap-1.5 ${
                        activeTab === 'POSITIONS'
                            ? 'text-slate-900 dark:text-white border-b-2 border-[#26a69a]'
                            : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-900 dark:hover:text-zinc-200'
                    }`}
                >
                    <span>Positions</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#26a69a]/10 text-[#26a69a] font-mono">
                        {positions.length}
                    </span>
                </button>
                <button
                    onClick={() => setActiveTab('OPEN_ORDERS')}
                    className={`py-2.5 transition-colors cursor-pointer ${
                        activeTab === 'OPEN_ORDERS'
                            ? 'text-slate-900 dark:text-white border-b-2 border-[#26a69a]'
                            : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-900 dark:hover:text-zinc-200'
                    }`}
                >
                    Open Orders ({openOrders.length})
                </button>
                <button
                    onClick={() => setActiveTab('ORDER_HISTORY')}
                    className={`py-2.5 transition-colors cursor-pointer ${
                        activeTab === 'ORDER_HISTORY'
                            ? 'text-slate-900 dark:text-white border-b-2 border-[#26a69a]'
                            : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-900 dark:hover:text-zinc-200'
                    }`}
                >
                    Order History
                </button>
                <button
                    onClick={() => setActiveTab('TRADE_HISTORY')}
                    className={`py-2.5 transition-colors cursor-pointer ${
                        activeTab === 'TRADE_HISTORY'
                            ? 'text-slate-900 dark:text-white border-b-2 border-[#26a69a]'
                            : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-900 dark:hover:text-zinc-200'
                    }`}
                >
                    Trade History
                </button>
                <button
                    onClick={() => setActiveTab('BALANCES')}
                    className={`py-2.5 transition-colors cursor-pointer ${
                        activeTab === 'BALANCES'
                            ? 'text-slate-900 dark:text-white border-b-2 border-[#26a69a]'
                            : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-900 dark:hover:text-zinc-200'
                    }`}
                >
                    Balances
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 text-xs font-mono">
                {!isAuthenticated ? (
                    <div className="flex flex-col items-center justify-center h-full py-8 text-center gap-3">
                        <p className="text-slate-500 dark:text-[#848e9c] text-xs font-sans">
                            Please log in or sign up to view your orders and balances.
                        </p>
                        <div className="flex items-center gap-3">
                            <Link
                                to="/login"
                                className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-900 dark:text-white text-xs font-semibold border border-slate-300 dark:border-white/10 transition-colors"
                            >
                                Log In
                            </Link>
                            <Link
                                to="/signup"
                                className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black text-xs font-semibold shadow-sm transition-colors"
                            >
                                Sign Up
                            </Link>
                        </div>
                    </div>
                ) : (
                    <>
                        {activeTab === 'POSITIONS' && (
                            positions.length === 0 ? (
                                <div className="text-slate-400 dark:text-zinc-500 text-center py-6 font-sans text-xs flex flex-col gap-1 items-center justify-center">
                                    <span>No open perpetual positions</span>
                                    <span className="text-[11px] text-slate-500">Place a Long or Short order above to open a position</span>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs font-mono">
                                        <thead>
                                            <tr className="text-slate-400 dark:text-[#848e9c] border-b border-slate-200 dark:border-white/5 pb-2 text-[10px] uppercase tracking-wider">
                                                <th className="pb-2 font-medium">Contract</th>
                                                <th className="pb-2 font-medium">Size</th>
                                                <th className="pb-2 font-medium">Entry Price</th>
                                                <th className="pb-2 font-medium">Mark Price</th>
                                                <th className="pb-2 font-medium">Est. Liq Price</th>
                                                <th className="pb-2 font-medium">Margin</th>
                                                <th className="pb-2 font-medium">Unrealized PnL (ROE)</th>
                                                <th className="pb-2 font-medium text-right">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                                            {positions.map((pos) => {
                                                const isLong = pos.side === 'LONG';
                                                return (
                                                    <tr key={pos.id} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02]">
                                                        <td className="py-2.5 font-sans">
                                                            <div className="flex items-center gap-2">
                                                                <CryptoLogo symbol={pos.symbol} size={18} />
                                                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isLong ? 'bg-[#26a69a]/10 text-[#26a69a] border border-[#26a69a]/20' : 'bg-[#ef5350]/10 text-[#ef5350] border border-[#ef5350]/20'}`}>
                                                                    {pos.side} {pos.leverage}x
                                                                </span>
                                                                <span className="font-bold text-slate-900 dark:text-white font-mono">{pos.symbol}</span>
                                                            </div>
                                                        </td>
                                                        <td className="py-2.5 text-slate-800 dark:text-zinc-200">{pos.size}</td>
                                                        <td className="py-2.5">${pos.entryPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                                                        <td className="py-2.5 font-bold text-slate-900 dark:text-white">${pos.markPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                                                        <td className="py-2.5 text-amber-500 font-medium">${pos.liqPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                                                        <td className={`py-2.5 font-bold ${pos.pnl >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'}`}>
                                                            {pos.pnl >= 0
                                                                ? `+$${pos.pnl.toFixed(2)} (+${pos.roe.toFixed(2)}%)`
                                                                : `-$${Math.abs(pos.pnl).toFixed(2)} (${pos.roe.toFixed(2)}%)`}
                                                        </td>
                                                        <td className="py-2.5 text-right">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleClosePosition(pos.id)}
                                                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-[11px] font-sans font-semibold text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                                                            >
                                                                Market Close
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )
                        )}

                        {activeTab === 'OPEN_ORDERS' && (
                            openOrders.length === 0 ? (
                                <div className="text-slate-400 dark:text-zinc-500 text-center py-4 font-sans text-xs">
                                    No open orders
                                </div>
                            ) : (
                                <table className="w-full text-left">
                                    <thead className="text-slate-400 dark:text-[#848e9c] text-[10px] uppercase tracking-wider border-b border-slate-200 dark:border-white/5">
                                        <tr>
                                            <th className="pb-2 font-normal">Symbol</th>
                                            <th className="pb-2 font-normal">Side</th>
                                            <th className="pb-2 font-normal">Type</th>
                                            <th className="pb-2 font-normal text-right">Price</th>
                                            <th className="pb-2 font-normal text-right">Amount</th>
                                            <th className="pb-2 font-normal text-right">Filled</th>
                                            <th className="pb-2 font-normal text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                                        {openOrders.map((order) => (
                                            <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-white/5">
                                                <td className="py-2 text-slate-900 dark:text-white font-medium">
                                                    <div className="flex items-center gap-1.5">
                                                        <CryptoLogo symbol={order.symbol} size={16} />
                                                        <span>{order.symbol.replace('_', '/')}</span>
                                                    </div>
                                                </td>
                                                <td className={`py-2 font-semibold ${order.side === 'BUY' ? 'text-[#26a69a]' : 'text-[#ef5350]'}`}>
                                                    {order.side}
                                                </td>
                                                <td className="py-2 text-slate-500 dark:text-zinc-400">{order.orderType}</td>
                                                <td className="py-2 text-right text-slate-800 dark:text-zinc-300">
                                                    {order.price ? Number(order.price).toFixed(2) : 'MARKET'}
                                                </td>
                                                <td className="py-2 text-right text-slate-800 dark:text-zinc-300">{Number(order.quantity).toFixed(4)}</td>
                                                <td className="py-2 text-right text-slate-400 dark:text-zinc-500">{Number(order.filledQuantity).toFixed(4)}</td>
                                                <td className="py-2 text-right">
                                                    <button
                                                        onClick={() => handleCancel(order.id)}
                                                        className="text-slate-400 dark:text-zinc-500 hover:text-[#ef5350] transition-colors cursor-pointer"
                                                        title="Cancel Order"
                                                    >
                                                        <XCircle className="h-4 w-4 inline" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )
                        )}

                        {activeTab === 'ORDER_HISTORY' && (
                            loading ? (
                                <div className="text-slate-400 dark:text-zinc-500 text-center py-4 font-sans text-xs">Loading order history...</div>
                            ) : orderHistory.length === 0 ? (
                                <div className="text-slate-400 dark:text-zinc-500 text-center py-4 font-sans text-xs">No order history</div>
                            ) : (
                                <table className="w-full text-left">
                                    <thead className="text-slate-400 dark:text-[#848e9c] text-[10px] uppercase tracking-wider border-b border-slate-200 dark:border-white/5">
                                        <tr>
                                            <th className="pb-2 font-normal">Symbol</th>
                                            <th className="pb-2 font-normal">Side</th>
                                            <th className="pb-2 font-normal">Type</th>
                                            <th className="pb-2 font-normal text-right">Price</th>
                                            <th className="pb-2 font-normal text-right">Amount</th>
                                            <th className="pb-2 font-normal text-right">Filled</th>
                                            <th className="pb-2 font-normal text-right">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                                        {orderHistory.map((order) => (
                                            <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-white/5">
                                                <td className="py-2 text-slate-900 dark:text-white">
                                                    <div className="flex items-center gap-1.5">
                                                        <CryptoLogo symbol={order.symbol} size={16} />
                                                        <span>{order.symbol.replace('_', '/')}</span>
                                                    </div>
                                                </td>
                                                <td className={`py-2 font-semibold ${order.side === 'BUY' ? 'text-[#26a69a]' : 'text-[#ef5350]'}`}>
                                                    {order.side}
                                                </td>
                                                <td className="py-2 text-slate-500 dark:text-zinc-400">{order.orderType}</td>
                                                <td className="py-2 text-right text-slate-800 dark:text-zinc-300">
                                                    {order.price ? Number(order.price).toFixed(2) : 'MARKET'}
                                                </td>
                                                <td className="py-2 text-right text-slate-800 dark:text-zinc-300">{Number(order.quantity).toFixed(4)}</td>
                                                <td className="py-2 text-right text-slate-500 dark:text-zinc-400">{Number(order.filledQuantity).toFixed(4)}</td>
                                                <td className="py-2 text-right">
                                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                                        order.status === 'FILLED' ? 'bg-[#26a69a]/15 text-[#26a69a] border border-[#26a69a]/30' :
                                                        (order.status === 'CANCELED' || order.status === 'CANCELLED') ? 'bg-zinc-500/10 text-zinc-400 border border-zinc-500/20' :
                                                        'bg-[#ef5350]/15 text-[#ef5350] border border-[#ef5350]/30'
                                                    }`}>
                                                        {order.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )
                        )}

                        {activeTab === 'TRADE_HISTORY' && (
                            loading ? (
                                <div className="text-slate-400 dark:text-zinc-500 text-center py-4 font-sans text-xs">Loading trade history...</div>
                            ) : tradeHistory.length === 0 ? (
                                <div className="text-slate-400 dark:text-zinc-500 text-center py-4 font-sans text-xs">No trade history</div>
                            ) : (
                                <table className="w-full text-left">
                                    <thead className="text-slate-400 dark:text-[#848e9c] text-[10px] uppercase tracking-wider border-b border-slate-200 dark:border-white/5">
                                        <tr>
                                            <th className="pb-2 font-normal">Trade ID</th>
                                            <th className="pb-2 font-normal">Side</th>
                                            <th className="pb-2 font-normal text-right">Price</th>
                                            <th className="pb-2 font-normal text-right">Quantity</th>
                                            <th className="pb-2 font-normal text-right">Total</th>
                                            <th className="pb-2 font-normal text-right">Time</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                                        {tradeHistory.map((trade) => (
                                            <tr key={trade.id} className="hover:bg-slate-50 dark:hover:bg-white/5">
                                                <td className="py-2 text-slate-500 dark:text-[#848e9c]">#{trade.id}</td>
                                                <td className={`py-2 font-semibold ${trade.takerSide === 'BUY' ? 'text-[#26a69a]' : 'text-[#ef5350]'}`}>
                                                    {trade.takerSide || 'TRADE'}
                                                </td>
                                                <td className="py-2 text-right text-slate-800 dark:text-zinc-200">{Number(trade.price).toFixed(2)}</td>
                                                <td className="py-2 text-right text-slate-700 dark:text-zinc-300">{Number(trade.quantity).toFixed(4)}</td>
                                                <td className="py-2 text-right text-slate-500 dark:text-zinc-400">{Number(trade.quoteQuantity || (Number(trade.price) * Number(trade.quantity))).toFixed(2)}</td>
                                                <td className="py-2 text-right text-slate-400 dark:text-zinc-500">
                                                    {trade.executedAt ? new Date(trade.executedAt).toLocaleTimeString() : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )
                        )}

                        {activeTab === 'BALANCES' && (
                            <table className="w-full text-left max-w-lg">
                                <thead className="text-slate-400 dark:text-[#848e9c] text-[10px] uppercase tracking-wider border-b border-slate-200 dark:border-white/5">
                                    <tr>
                                        <th className="pb-2 font-normal">Asset</th>
                                        <th className="pb-2 font-normal text-right">Total</th>
                                        <th className="pb-2 font-normal text-right">Available</th>
                                        <th className="pb-2 font-normal text-right">Locked</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                                    {balances.map((b) => (
                                        <tr key={b.asset} className="hover:bg-slate-50 dark:hover:bg-white/5">
                                            <td className="py-2 text-slate-900 dark:text-white font-sans font-medium">
                                                <div className="flex items-center gap-2">
                                                    <CryptoLogo symbol={b.asset} size={16} />
                                                    <span>{b.asset}</span>
                                                </div>
                                            </td>
                                            <td className="py-2 text-right text-slate-700 dark:text-zinc-300">{b.total.toFixed(4)}</td>
                                            <td className="py-2 text-right text-[#26a69a] font-medium">{b.available.toFixed(4)}</td>
                                            <td className="py-2 text-right text-slate-400 dark:text-zinc-500">{b.locked.toFixed(4)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}