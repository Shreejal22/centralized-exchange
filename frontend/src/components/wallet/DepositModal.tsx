import { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Copy, Check, QrCode, ArrowDownRight, AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useAccountStore } from '@/store/useAccountStore';
import { depositFunds } from '@/api/account';

import { CryptoLogo } from '@/components/common/CryptoLogo';

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DepositModal({ isOpen, onClose }: DepositModalProps) {
  const { isAuthenticated } = useAuthStore();
  const { updateBalance } = useAccountStore();

  const [asset, setAsset] = useState<'USDT' | 'BTC'>('USDT');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const btcAddress = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
  const usdtAddress = '0x71C...4399b2 (ERC20 / Arbitrum)';
  const currentAddress = asset === 'BTC' ? btcAddress : usdtAddress;

  const handleCopy = () => {
    navigator.clipboard.writeText(currentAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSimulateDeposit = async (amount: string) => {
    if (!isAuthenticated) {
      onClose();
      window.location.href = '/login';
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const numAmount = parseFloat(amount);
      const currentBalances = useAccountStore.getState().balances;
      const existing = currentBalances.find((b) => b.asset === asset);

      const baseAvail = existing ? existing.available : (asset === 'USDT' ? 100000 : 1.0);
      const baseLocked = existing ? existing.locked : 0;
      const newAvail = baseAvail + numAmount;
      const newTotal = baseAvail + baseLocked + numAmount;

      updateBalance({
        asset,
        available: newAvail,
        locked: baseLocked,
        total: newTotal,
      });

      // Also notify backend if online
      depositFunds(asset, amount).catch(() => {});
      setSuccessMsg(`Deposit successful! Credited ${amount} ${asset} to your account.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Deposit simulation failed');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div
        className="relative w-full max-w-md bg-[#0c0c0e] border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col gap-5 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-zinc-800 border border-white/10 flex items-center justify-center text-white font-bold">
              <ArrowDownRight className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Deposit Crypto</h2>
              <p className="text-[11px] text-zinc-400">Transfer funds to your trading wallet</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-white/[0.06] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Asset Selector */}
        <div className="flex bg-zinc-900/60 p-1 rounded-xl text-xs font-semibold border border-white/5">
          <button
            type="button"
            onClick={() => { setAsset('USDT'); setSuccessMsg(null); }}
            className={`flex-1 py-2 rounded-lg transition-colors flex items-center justify-center gap-2 ${
              asset === 'USDT'
                ? 'bg-white/10 text-white font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <CryptoLogo symbol="USDT" size={16} />
            <span>USDT (Tether)</span>
          </button>
          <button
            type="button"
            onClick={() => { setAsset('BTC'); setSuccessMsg(null); }}
            className={`flex-1 py-2 rounded-lg transition-colors flex items-center justify-center gap-2 ${
              asset === 'BTC'
                ? 'bg-white/10 text-white font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <CryptoLogo symbol="BTC" size={16} />
            <span>BTC (Bitcoin)</span>
          </button>
        </div>

        {/* QR Code & Address Display */}
        <div className="flex flex-col items-center gap-3 p-4 bg-[#111114] border border-white/5 rounded-xl text-center">
          <div className="h-32 w-32 bg-white rounded-xl p-2 flex items-center justify-center shadow-md">
            <div className="h-full w-full border-2 border-dashed border-zinc-800 rounded-lg flex flex-col items-center justify-center text-zinc-800">
              <QrCode className="h-16 w-16 text-zinc-900" />
              <span className="text-[9px] font-mono font-bold mt-1">{asset} ADDRESS</span>
            </div>
          </div>

          <div className="w-full text-left">
            <span className="text-[10px] text-zinc-400 uppercase tracking-wider block mb-1 font-mono">
              {asset} Deposit Address
            </span>
            <div className="flex items-center justify-between gap-2 bg-[#09090b] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-zinc-300">
              <span className="truncate">{currentAddress}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="text-zinc-400 hover:text-white p-1 shrink-0 transition-colors"
                title="Copy Address"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Feedback messages */}
        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs px-3 py-2 rounded-lg flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs px-3 py-2 rounded-lg flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Simulation / Instant Faucet */}
        <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span className="font-semibold text-zinc-300">
              Instant Sandbox Faucet:
            </span>
            <span className="text-[10px] text-zinc-500">Free demo testnet funds</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSimulateDeposit(asset === 'USDT' ? '10000.00' : '0.50')}
              className="py-2 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white border border-white/10 transition-colors disabled:opacity-50 text-center active:scale-[0.99]"
            >
              {loading ? 'Crediting…' : `+${asset === 'USDT' ? '10,000 USDT' : '0.50 BTC'}`}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSimulateDeposit(asset === 'USDT' ? '50000.00' : '2.00')}
              className="py-2 px-3 rounded-lg bg-white hover:bg-zinc-200 text-xs font-semibold text-black transition-colors disabled:opacity-50 text-center active:scale-[0.99]"
            >
              {loading ? 'Crediting…' : `+${asset === 'USDT' ? '50,000 USDT' : '2.00 BTC'}`}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
