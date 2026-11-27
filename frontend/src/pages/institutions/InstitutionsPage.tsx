import { Navbar } from '@/components/layout/Navbar';
import SpotlightCard from '@/components/SpotlightCard';
import { Building2, Cpu, Network, ShieldCheck, Mail, ArrowUpRight, Terminal } from 'lucide-react';
import { Link } from 'react-router-dom';

export function InstitutionsPage() {
  return (
    <div className="min-h-screen bg-[#f4f5f8] dark:bg-[#0b0e11] text-slate-800 dark:text-white flex flex-col font-sans transition-colors duration-200">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-10 flex flex-col gap-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-200 dark:border-white/10 pb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-300 text-xs font-mono mb-3">
              <Building2 className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
              Institutional Prime Brokerage
            </div>
            <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Institutional Trading Infrastructure
            </h1>
            <p className="text-slate-600 dark:text-zinc-400 text-sm mt-2 max-w-xl">
              Engineered for algorithmic funds, quantitative desks, and high-frequency market makers requiring deterministic microsecond execution.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/trade/BTC_USDT"
              className="px-6 py-3 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 text-white dark:text-black font-semibold text-sm transition-all flex items-center gap-1.5"
            >
              Open Terminal <ArrowUpRight className="h-4 w-4 text-white dark:text-black" />
            </Link>
          </div>
        </div>

        {/* Core Architecture Cards with React Bits SpotlightCard */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <SpotlightCard
            spotlightColor="rgba(255, 255, 255, 0.08)"
            className="p-6 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] hover:border-[#26a69a]/40 rounded-2xl flex flex-col gap-3 transition-all shadow-xs"
          >
            <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200 flex items-center justify-center mb-1">
              <Cpu className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Ultra-Low Deterministic Core</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              In-memory deterministic matching core with strict LMAX disruptor ring-buffer pipeline and zero lock contention.
            </p>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(255, 255, 255, 0.08)"
            className="p-6 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] hover:border-[#26a69a]/40 rounded-2xl flex flex-col gap-3 transition-all shadow-xs"
          >
            <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200 flex items-center justify-center mb-1">
              <Network className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">FIX 4.4 &amp; Binary Feeds</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Standard FIX protocol gateways and ultra-compact WebSocket binary feeds for real-time order entry and drop-copy audit trails.
            </p>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(255, 255, 255, 0.08)"
            className="p-6 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] hover:border-[#26a69a]/40 rounded-2xl flex flex-col gap-3 transition-all shadow-xs"
          >
            <div className="h-10 w-10 rounded-xl bg-[#26a69a]/10 border border-[#26a69a]/20 text-[#26a69a] flex items-center justify-center mb-1">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Segregated Custody</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Multi-party computation (MPC) cold storage architecture with strict multi-sig quorum and cryptographic proof of reserves.
            </p>
          </SpotlightCard>
        </div>

        {/* Spec Overview */}
        <div className="bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xs">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-mono text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 font-bold">
              <Terminal className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" /> Direct Colocation Available
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Equinix LD4 &amp; NY4 Cross-Connects</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-lg leading-relaxed">
              Direct 10Gbps cross-connects available for designated market makers and proprietary trading firms with dedicated bandwidth quotas.
            </p>
          </div>

          <a
            href="mailto:institutional@obsidian.exchange"
            className="px-6 py-3 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 text-white dark:text-black font-semibold text-xs transition-all flex items-center gap-2 shrink-0"
          >
            <Mail className="h-4 w-4" />
            Contact Institutional Sales
          </a>
        </div>
      </main>
    </div>
  );
}
