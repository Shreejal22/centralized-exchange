import { useMarketStore } from '@/store/useMarketStore';

interface RecentTradesProps {
  currentPairId: string;
}

export function RecentTrades({ currentPairId }: RecentTradesProps) {
  const displayPair = currentPairId.replace('_', '/');
  const { recentTrades } = useMarketStore(); 

  return (
    <div className="flex flex-col h-full bg-[#0c0c0e] text-xs font-mono">
      
      {/* Headers - This uses displayPair, fixing the warning */}
      <div className="flex items-center p-3 border-b border-white/5">
        <span className="text-white font-sans font-semibold">Recent Trades</span>
      </div>
      
      <div className="grid grid-cols-3 px-3 py-2 text-[10px] text-zinc-500 border-b border-white/5">
        <span>Price ({displayPair.split('/')[1]})</span>
        <span className="text-right">Size ({displayPair.split('/')[0]})</span>
        <span className="text-right">Time</span>
      </div>

      <div className="flex flex-col flex-1 overflow-y-auto">
        {recentTrades.map((trade) => (
          <div key={trade.id} className="grid grid-cols-3 px-3 py-1.5 hover:bg-white/5 cursor-pointer">
            <span className={trade.isBuyerMaker ? 'text-rose-400' : 'text-emerald-400'}>
              {trade.price.toFixed(2)}
            </span>
            <span className="text-right text-zinc-300">{trade.size.toFixed(4)}</span>
            <span className="text-right text-zinc-500">{trade.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}