import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ArrowRight, 
  Zap, 
  Coins, 
  BarChart3, 
  CheckCircle2, 
  ExternalLink,
  ChevronRight,
  Shield,
  Activity,
  Target,
  TrendingDown
} from 'lucide-react';
import SplitText from '@/components/SplitText';
import { Navbar } from '@/components/layout/Navbar';
import { HeroChartPreview } from '@/components/terminal/HeroChartPreview';
import { usePlatformStats, useLiveMarkets } from '@/api/liveMarkets';
import { useMarketStore } from '@/store/useMarketStore';
import { useAuthStore } from '@/store/useAuthStore';
import { triggerGoogleOAuth } from '@/lib/oauth';
import { CryptoLogo } from '@/components/common/CryptoLogo';

export function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const { markets } = useLiveMarkets(15000);
  const { lastPrice, change24h } = useMarketStore();
  const platformStats = usePlatformStats(30000);

  const [authInput, setAuthInput] = useState('');
  const [candleMode, setCandleMode] = useState<'BULL' | 'BEAR'>('BULL');

  const btcMarket = markets.find((m) => m.symbol === 'BTC_USDT');
  const safeBtcPrice = btcMarket?.price ?? lastPrice ?? 74420.0;
  const safeBtcChange = btcMarket?.change24h ?? change24h ?? 0.28;

  const handleHeroSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (authInput.trim()) {
      navigate(`/signup?email=${encodeURIComponent(authInput.trim())}`);
    } else {
      navigate('/signup');
    }
  };

  const handleSocialGoogle = () => {
    triggerGoogleOAuth(
      (_user) => {
        navigate('/trade/BTC_USDT');
      },
      (_err) => {
        navigate('/signup');
      },
      () => {
        navigate('/signup');
      }
    );
  };

  const handleStartTrading = () => {
    if (isAuthenticated) {
      navigate('/trade/BTC_USDT');
    } else {
      navigate('/signup');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] dark:bg-[#0b0e11] text-slate-800 dark:text-white font-sans transition-colors duration-200 selection:bg-[#26a69a]/30">
      <Navbar />

      {/* ============================================================ */}
      {/* 1. HERO SECTION (Screen 1)                                   */}
      {/* ============================================================ */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 pt-14 pb-16 flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
        {/* Left Hero Column */}
        <div className="flex-1 text-center lg:text-left space-y-6">
          <SplitText
            text="Trade crypto with institutional precision."
            className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.08]"
            delay={25}
            duration={0.5}
            ease="power3.out"
            splitType="chars"
            from={{ opacity: 0, y: 16 }}
            to={{ opacity: 1, y: 0 }}
          />

          <p className="text-base sm:text-lg text-slate-600 dark:text-zinc-400 max-w-lg mx-auto lg:mx-0 leading-relaxed">
            Experience ultra-fast matching, deep order book liquidity, live global pricing, and a sleek Obsidian terminal designed for serious traders.
          </p>

          {/* Hero Auth Input Section */}
          <div className="max-w-md mx-auto lg:mx-0 space-y-3 pt-2">
            <form
              onSubmit={handleHeroSignUp}
              className="flex items-center p-1.5 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] hover:border-slate-300 dark:hover:border-zinc-600 focus-within:border-[#26a69a] rounded-2xl shadow-sm transition-all"
            >
              <input
                type="email"
                value={authInput}
                onChange={(e) => setAuthInput(e.target.value)}
                placeholder="Enter your email"
                className="flex-1 bg-transparent px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 outline-none font-sans"
              />
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#26a69a] hover:bg-[#208b81] text-white font-bold text-sm transition-all shadow-md active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                Sign Up
              </button>
            </form>

            {/* Social Continue With (Google OAuth) */}
            <div className="flex items-center justify-between sm:justify-start gap-3 text-xs text-slate-500 dark:text-zinc-400 font-medium">
              <span>Or sign up with:</span>
              <button
                type="button"
                onClick={handleSocialGoogle}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#161a1e] hover:bg-slate-50 dark:hover:bg-zinc-800 border border-slate-200 dark:border-[#2b3139] text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors shadow-xs cursor-pointer"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Google</span>
              </button>
            </div>
          </div>

          {/* Action Link Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
            <button
              type="button"
              onClick={handleStartTrading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-sm transition-all shadow-md active:scale-[0.98] cursor-pointer"
            >
              Start Trading Now <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              to="/learn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white dark:bg-white/[0.05] hover:bg-slate-100 dark:hover:bg-white/10 text-slate-800 dark:text-zinc-200 font-semibold text-sm transition-all border border-slate-200 dark:border-white/10 shadow-xs"
            >
              How Trading Works <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Right Hero Preview: Interactive Live Terminal Mockup */}
        <div className="flex-1 relative w-full max-w-lg lg:max-w-none">
          <div className="relative rounded-2xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] overflow-hidden flex flex-col h-[410px] shadow-2xl">
            {/* Mockup Header */}
            <div className="h-11 border-b border-slate-200 dark:border-[#2b3139] flex items-center px-4 justify-between bg-slate-50 dark:bg-[#161a1e] shrink-0">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-zinc-700"></div>
                  <div className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-zinc-700"></div>
                  <div className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-zinc-700"></div>
                </div>
                <span className="text-xs text-slate-700 dark:text-zinc-300 ml-2 flex items-center gap-1.5 font-bold">
                  <CryptoLogo symbol="BTC" size={18} /> BTC / USDT
                </span>
              </div>
              <div className="text-xs font-mono text-slate-900 dark:text-white flex items-center gap-2">
                <span className="font-bold">
                  ${safeBtcPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className={`text-[11px] font-semibold ${safeBtcChange >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'}`}>
                  {safeBtcChange >= 0 ? '+' : ''}{safeBtcChange.toFixed(2)}%
                </span>
              </div>
            </div>

            {/* Mockup Body: Real lightweight-charts Canvas */}
            <div className="flex-1 flex p-2 gap-2 min-h-0 bg-slate-50/50 dark:bg-[#0b0e11]">
              <div className="flex-1 rounded-xl overflow-hidden border border-slate-200 dark:border-white/5 relative">
                <HeroChartPreview />
              </div>

              {/* Side Fast Order Preview */}
              <div className="w-40 hidden sm:flex flex-col gap-2 p-3 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-xl shrink-0">
                <div className="flex bg-slate-100 dark:bg-[#0b0e11] p-0.5 rounded-lg border border-slate-200 dark:border-[#2b3139]">
                  <div className="flex-1 text-center py-1 text-[10px] font-bold bg-[#26a69a] text-white rounded">
                    Buy
                  </div>
                  <div className="flex-1 text-center py-1 text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                    Sell
                  </div>
                </div>
                <div className="space-y-1.5 text-[10px] font-mono">
                  <div className="text-slate-400 dark:text-zinc-400 uppercase tracking-wider">
                    Price (USDT)
                  </div>
                  <div className="h-7 bg-slate-100 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] rounded px-2 flex items-center text-slate-900 dark:text-white font-bold">
                    ${safeBtcPrice.toFixed(2)}
                  </div>
                  <div className="text-slate-400 dark:text-zinc-400 uppercase tracking-wider pt-1">
                    Amount (BTC)
                  </div>
                  <div className="h-7 bg-slate-100 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] rounded px-2 flex items-center text-slate-900 dark:text-white font-bold">
                    0.5000
                  </div>
                </div>
                <Link
                  to="/trade/BTC_USDT"
                  className="mt-auto h-7 bg-[#26a69a] hover:bg-[#208b81] rounded-lg flex items-center justify-center text-[10px] font-bold text-white shadow-xs transition-colors"
                >
                  Trade Terminal →
                </Link>
              </div>
            </div>

            {/* Mockup Footer */}
            <div className="h-8 border-t border-slate-200 dark:border-[#2b3139] flex items-center justify-between px-4 bg-slate-50 dark:bg-[#161a1e] shrink-0">
              <span className="text-[9px] text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 font-mono">
                <span className="h-1.5 w-1.5 rounded-full bg-[#26a69a] animate-pulse"></span> Binance Live Feed Active
              </span>
              <span className="text-[9px] text-slate-400 dark:text-zinc-500 font-mono">
                20 Pairs Supported
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. PLATFORM STATS BAR                                        */}
      {/* ============================================================ */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pb-24">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 p-6 sm:p-8 border border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#161a1e] rounded-2xl shadow-xs transition-colors">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 uppercase tracking-wider font-semibold">
              <BarChart3 className="h-3.5 w-3.5 text-[#26a69a]" />
              24h Global Volume
            </div>
            <div className="text-2xl font-mono font-extrabold text-slate-900 dark:text-white">
              {platformStats.globalVolume24h}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
              Live aggregated crypto market
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 uppercase tracking-wider font-semibold">
              <Coins className="h-3.5 w-3.5 text-[#26a69a]" />
              Assets Listed
            </div>
            <div className="text-2xl font-mono font-extrabold text-slate-900 dark:text-white">
              20+
            </div>
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
              Spot & Perpetual markets
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 uppercase tracking-wider font-semibold">
              <Zap className="h-3.5 w-3.5 text-[#26a69a]" />
              Execution Speed
            </div>
            <div className="text-2xl font-mono font-extrabold text-slate-900 dark:text-white text-emerald-500 dark:text-emerald-400">
              {platformStats.executionSpeed}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
              Sub-millisecond matching
            </span>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3. THE LEARNING JOURNEY (Expansive, Vertical Flow)           */}
      {/* ============================================================ */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 space-y-32 pb-32">
        {/* Section Intro */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.1]">
            How modern crypto trading actually works.
          </h2>
          <p className="text-base sm:text-lg text-slate-600 dark:text-zinc-400 leading-relaxed">
            Skip the confusing jargon. Understand the exact mechanics of matching engines, real-time order books, candlestick price action, and risk preservation.
          </p>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* MODULE 1: The Trade Lifecycle (Horizontal Pipeline)          */}
        {/* ------------------------------------------------------------ */}
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          <div className="flex-1 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#26a69a] tracking-wider uppercase">
              <span>01 / Order Lifecycle</span>
            </div>
            <h3 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              From click to matching in under 10 milliseconds.
            </h3>
            <p className="text-slate-600 dark:text-zinc-400 text-sm sm:text-base leading-relaxed">
              When you submit a trade on Obsidian, your order bypasses traditional payment intermediaries. It is cryptographically signed, submitted directly into our high-frequency matching engine, and paired against counterparty liquidity instantly.
            </p>

            <ul className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-zinc-300 font-medium">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#26a69a] shrink-0" />
                <span>Deterministic price-time priority matching algorithm</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#26a69a] shrink-0" />
                <span>Zero internal slippage on filled limit orders</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#26a69a] shrink-0" />
                <span>Instant balance credit to your collateralized wallet</span>
              </li>
            </ul>

            <div className="pt-2">
              <Link
                to="/learn"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#26a69a] hover:text-[#208b81] transition-colors"
              >
                Read comprehensive lifecycle guide <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Module 1 UI Graphic: Interactive Execution Pipeline */}
          <div className="flex-1 w-full max-w-xl">
            <div className="rounded-2xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] p-6 sm:p-8 shadow-xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-white/5">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#26a69a]" /> Execution Workflow
                </span>
                <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">
                  3.8ms average latency
                </span>
              </div>

              {/* Step Flow Nodes */}
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-xs font-bold text-slate-800 dark:text-white shrink-0">
                    1
                  </div>
                  <div className="flex-1 p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">User Submits Order</div>
                      <div className="text-[11px] text-slate-400 font-mono">BUY 0.50 BTC @ $74,420</div>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-500 font-bold">Signed</span>
                  </div>
                </div>

                <div className="ml-4 pl-4 border-l-2 border-dashed border-[#26a69a]/40 py-1" />

                <div className="flex items-center gap-4">
                  <div className="h-9 w-9 rounded-xl bg-[#26a69a]/10 border border-[#26a69a]/30 flex items-center justify-center text-xs font-bold text-[#26a69a] shrink-0">
                    2
                  </div>
                  <div className="flex-1 p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">Matching Engine Queue</div>
                      <div className="text-[11px] text-slate-400 font-mono">Matched vs Ask #9820</div>
                    </div>
                    <span className="text-[10px] font-mono text-[#26a69a] font-bold">In-Memory</span>
                  </div>
                </div>

                <div className="ml-4 pl-4 border-l-2 border-dashed border-[#26a69a]/40 py-1" />

                <div className="flex items-center gap-4">
                  <div className="h-9 w-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-xs font-bold text-emerald-500 shrink-0">
                    3
                  </div>
                  <div className="flex-1 p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">Settlement & Custody</div>
                      <div className="text-[11px] text-slate-400 font-mono">Balances Updated Instantly</div>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-500 font-bold">100% Filled</span>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">Order ID: #ord_99014</span>
                <span className="text-[#26a69a] font-bold">Execution Fee: $0.00 (Maker)</span>
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* MODULE 2: Order Book & Liquidity (Bids vs Asks)              */}
        {/* ------------------------------------------------------------ */}
        <div className="flex flex-col-reverse lg:flex-row items-center gap-12 lg:gap-16">
          {/* Module 2 Graphic: Open Live Order Book Visualizer */}
          <div className="flex-1 w-full max-w-xl">
            <div className="rounded-2xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] p-6 sm:p-8 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Target className="h-4 w-4 text-[#ef5350]" /> Live Order Book Depth
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  BTC / USDT
                </span>
              </div>

              {/* Asks (Sell Orders) */}
              <div className="space-y-1 font-mono text-xs">
                <div className="flex justify-between text-[10px] text-slate-400 uppercase tracking-wider pb-1">
                  <span>Price (USDT)</span>
                  <span>Amount (BTC)</span>
                  <span>Total</span>
                </div>
                {[
                  { price: '74,424.50', amount: '1.240', total: '3.890', pct: '75%' },
                  { price: '74,423.00', amount: '0.812', total: '2.650', pct: '50%' },
                  { price: '74,421.50', amount: '0.450', total: '1.838', pct: '30%' },
                ].map((row, i) => (
                  <div key={i} className="relative flex justify-between py-1 px-2 rounded overflow-hidden">
                    <div
                      className="absolute right-0 top-0 bottom-0 bg-red-500/10 dark:bg-red-500/15 transition-all"
                      style={{ width: row.pct }}
                    />
                    <span className="relative text-[#ef5350] font-bold">{row.price}</span>
                    <span className="relative text-slate-600 dark:text-zinc-300">{row.amount}</span>
                    <span className="relative text-slate-400">{row.total}</span>
                  </div>
                ))}
              </div>

              {/* Mid Spread */}
              <div className="py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 flex items-center justify-between font-mono text-xs">
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span className="text-[#26a69a] text-sm">↑</span> $74,420.00 Mid Market
                </span>
                <span className="text-[11px] text-slate-400">Spread: $0.50 (0.0007%)</span>
              </div>

              {/* Bids (Buy Orders) */}
              <div className="space-y-1 font-mono text-xs">
                {[
                  { price: '74,419.50', amount: '0.950', total: '0.950', pct: '35%' },
                  { price: '74,418.00', amount: '1.540', total: '2.490', pct: '60%' },
                  { price: '74,416.50', amount: '2.100', total: '4.590', pct: '85%' },
                ].map((row, i) => (
                  <div key={i} className="relative flex justify-between py-1 px-2 rounded overflow-hidden">
                    <div
                      className="absolute right-0 top-0 bottom-0 bg-emerald-500/10 dark:bg-emerald-500/15 transition-all"
                      style={{ width: row.pct }}
                    />
                    <span className="relative text-[#26a69a] font-bold">{row.price}</span>
                    <span className="relative text-slate-600 dark:text-zinc-300">{row.amount}</span>
                    <span className="relative text-slate-400">{row.total}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Module 2 Text */}
          <div className="flex-1 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#26a69a] tracking-wider uppercase">
              <span>02 / Market Liquidity</span>
            </div>
            <h3 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              The Order Book. Where supply meets demand.
            </h3>
            <p className="text-slate-600 dark:text-zinc-400 text-sm sm:text-base leading-relaxed">
              Markets are not a single fixed price—they are an active queue of bids and asks. The green bids represent the highest prices buyers are willing to pay, while the red asks represent the lowest prices sellers will accept.
            </p>

            <div className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-zinc-300">
              <div className="p-3 rounded-xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139]">
                <div className="font-bold text-slate-900 dark:text-white mb-0.5">Limit Orders (Makers)</div>
                <div className="text-slate-500 dark:text-zinc-400 text-xs">
                  Sit patiently on the order book at a specific price, providing liquidity to other traders.
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139]">
                <div className="font-bold text-slate-900 dark:text-white mb-0.5">Market Orders (Takers)</div>
                <div className="text-slate-500 dark:text-zinc-400 text-xs">
                  Consume resting liquidity immediately at the best available rate for instant execution.
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Link
                to="/learn"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#26a69a] hover:text-[#208b81] transition-colors"
              >
                Learn more about order types <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* MODULE 3: Anatomy of a Candlestick (Reading the Tape)        */}
        {/* ------------------------------------------------------------ */}
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          <div className="flex-1 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#26a69a] tracking-wider uppercase">
              <span>03 / Price Action</span>
            </div>
            <h3 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              Deconstruct every single price move.
            </h3>
            <p className="text-slate-600 dark:text-zinc-400 text-sm sm:text-base leading-relaxed">
              Every candlestick encapsulates four critical data points in time: Open, High, Low, and Close (OHLC). Learning to read candle bodies and shadows reveals whether buyers or sellers are winning the session.
            </p>

            <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 w-fit">
              <button
                type="button"
                onClick={() => setCandleMode('BULL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  candleMode === 'BULL'
                    ? 'bg-[#26a69a] text-white shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                Bullish Candle (Green)
              </button>
              <button
                type="button"
                onClick={() => setCandleMode('BEAR')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  candleMode === 'BEAR'
                    ? 'bg-[#ef5350] text-white shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                Bearish Candle (Red)
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed font-mono">
              {candleMode === 'BULL'
                ? 'Bullish session: The closing price finished HIGHER than the opening price. Buyers pushed price aggressively up from the session low.'
                : 'Bearish session: The closing price finished LOWER than the opening price. Sellers overwhelmed buyer demand throughout the interval.'}
            </p>

            <div className="pt-2">
              <Link
                to="/learn"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#26a69a] hover:text-[#208b81] transition-colors"
              >
                Explore candlestick patterns <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Module 3 Graphic: Visual Candlestick Diagram */}
          <div className="flex-1 w-full max-w-xl">
            <div className="rounded-2xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] p-8 shadow-xl flex flex-col sm:flex-row items-center justify-around gap-8">
              {/* Candlestick Visualizer */}
              <div className="relative flex flex-col items-center">
                {/* Upper Wick */}
                <div className="w-1.5 h-14 bg-slate-400 dark:bg-zinc-600 rounded-t" />
                
                {/* Real Body */}
                <div
                  className={`w-16 h-36 rounded-md flex flex-col justify-between p-2 shadow-lg transition-colors ${
                    candleMode === 'BULL'
                      ? 'bg-[#26a69a] border border-[#208b81]'
                      : 'bg-[#ef5350] border border-[#d32f2f]'
                  }`}
                >
                  <span className="text-[10px] text-white font-mono font-bold">
                    {candleMode === 'BULL' ? 'Close' : 'Open'}
                  </span>
                  <span className="text-[10px] text-white/90 font-mono font-bold text-center uppercase tracking-wider text-[9px]">
                    Real Body
                  </span>
                  <span className="text-[10px] text-white font-mono font-bold">
                    {candleMode === 'BULL' ? 'Open' : 'Close'}
                  </span>
                </div>

                {/* Lower Wick */}
                <div className="w-1.5 h-14 bg-slate-400 dark:bg-zinc-600 rounded-b" />
              </div>

              {/* Annotation Callouts */}
              <div className="space-y-4 text-xs font-mono">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase">Upper Wick (Shadow)</div>
                  <div className="font-bold text-slate-900 dark:text-white">Session High ($75,100)</div>
                  <div className="text-[10px] text-slate-500">Maximum price reached before seller pushback</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase">Real Body (Open vs Close)</div>
                  <div className={`font-bold ${candleMode === 'BULL' ? 'text-[#26a69a]' : 'text-[#ef5350]'}`}>
                    {candleMode === 'BULL' ? '+$1,200 Net Gain' : '-$1,200 Net Loss'}
                  </div>
                  <div className="text-[10px] text-slate-500">Spread between starting and final price</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase">Lower Wick (Shadow)</div>
                  <div className="font-bold text-slate-900 dark:text-white">Session Low ($73,600)</div>
                  <div className="text-[10px] text-slate-500">Deepest dip defended by active buy orders</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* MODULE 4: Risk Management & The Stop Loss Floor              */}
        {/* ------------------------------------------------------------ */}
        <div className="flex flex-col-reverse lg:flex-row items-center gap-12 lg:gap-16">
          {/* Module 4 Graphic: Visual Stop Loss Graph */}
          <div className="flex-1 w-full max-w-xl">
            <div className="rounded-2xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] p-6 sm:p-8 shadow-xl space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingDown className="h-4 w-4 text-[#ef5350]" /> Automated Capital Protection
                </span>
              </div>

              {/* Custom SVG Price Drop with Stop Loss Floor */}
              <div className="relative h-44 bg-slate-50 dark:bg-[#0b0e11] rounded-xl border border-slate-200 dark:border-white/5 p-4 flex flex-col justify-between overflow-hidden">
                {/* SVG Curve */}
                <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 400 160">
                  <defs>
                    <linearGradient id="dropGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#26a69a" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#ef5350" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  {/* Danger Zone below Stop Loss */}
                  <rect x="0" y="115" width="400" height="45" fill="rgba(239, 83, 80, 0.08)" />
                  {/* Price Path */}
                  <path
                    d="M 10 30 Q 80 20, 140 60 T 260 115 T 390 145"
                    fill="none"
                    stroke="#ef5350"
                    strokeWidth="2.5"
                  />
                  {/* Stop Loss Floor Line */}
                  <line
                    x1="0"
                    y1="115"
                    x2="400"
                    y2="115"
                    stroke="#ef5350"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />
                </svg>

                <div className="relative z-10 flex justify-between text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-white/10 font-bold text-slate-900 dark:text-white">
                    Entry: $76,000
                  </span>
                  <span className="text-slate-400 text-[10px]">Market Drawdown</span>
                </div>

                <div className="relative z-10 flex justify-between items-center text-[11px] font-mono">
                  <span className="px-2.5 py-1 rounded-md bg-[#ef5350] text-white font-bold text-[10px] shadow-sm">
                    Stop Loss Trigger @ $72,500
                  </span>
                  <span className="text-[#ef5350] font-bold text-[10px]">
                    Position Closed Safely
                  </span>
                </div>
              </div>

              {/* Protective Comparison Bar */}
              <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 space-y-1">
                  <div className="text-[10px] text-slate-400">With Stop Loss</div>
                  <div className="text-emerald-500 font-bold">-2.5% Loss Max</div>
                  <div className="text-[10px] text-slate-400">Capital 97.5% Preserved</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 space-y-1">
                  <div className="text-[10px] text-slate-400">Without Stop Loss</div>
                  <div className="text-[#ef5350] font-bold">-38.2% Drawdown</div>
                  <div className="text-[10px] text-slate-400">Catastrophic account risk</div>
                </div>
              </div>
            </div>
          </div>

          {/* Module 4 Text */}
          <div className="flex-1 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#26a69a] tracking-wider uppercase">
              <span>04 / Capital Preservation</span>
            </div>
            <h3 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              Protect capital before chasing returns.
            </h3>
            <p className="text-slate-600 dark:text-zinc-400 text-sm sm:text-base leading-relaxed">
              Professional trading is fundamentally about longevity. By placing an automated stop-loss order at the time of entry, you decide your worst-case exit before market volatility tests your emotions.
            </p>

            <ul className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-zinc-300 font-medium">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#26a69a] shrink-0" />
                <span>Automated liquidation triggers execute even when you are offline</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#26a69a] shrink-0" />
                <span>Calculated position sizing prevents oversized portfolio drawdowns</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#26a69a] shrink-0" />
                <span>Pair stop losses with take-profit orders for automated trading</span>
              </li>
            </ul>

            <div className="pt-2">
              <Link
                to="/learn"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-xs transition-all shadow-md active:scale-[0.98] cursor-pointer"
              >
                Go to Full Learning Academy <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 4. PROOF OF RESERVES & ON-CHAIN SOLVENCY (Continuous Flow)  */}
      {/* ============================================================ */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 py-24 border-t border-slate-200 dark:border-[#2b3139]">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          <div className="flex-1 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#26a69a] tracking-wider uppercase">
              <Shield className="h-4 w-4" />
              <span>Cryptographic Solvency</span>
            </div>
            <h3 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              Don't trust exchange promises. Verify on-chain.
            </h3>
            <p className="text-slate-600 dark:text-zinc-400 text-sm sm:text-base leading-relaxed">
              Unlike traditional exchanges that hide their balance sheets behind closed doors, Obsidian publishes cryptographic Merkle tree liability commitments daily directly onto the Ethereum Sepolia blockchain. Any user can mathematically prove their balance is 100% reserved and solvent on-chain.
            </p>

            <ul className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-zinc-300 font-medium">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#26a69a] shrink-0" />
                <span>Verified Sepolia smart contract with immutable bytecode</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#26a69a] shrink-0" />
                <span>85%+ total reserves safeguarded in time-locked cold multi-sig vaults</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#26a69a] shrink-0" />
                <span>Self-verifiable Merkle inclusion proofs protecting user privacy</span>
              </li>
            </ul>

            <div className="pt-2">
              <Link
                to="/reserves"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-xs transition-all shadow-md active:scale-[0.98] cursor-pointer"
              >
                Verify Proof of Reserves <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Right Column: Live On-Chain PoR Verifier Display */}
          <div className="flex-1 w-full max-w-xl">
            <div className="rounded-2xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] p-6 sm:p-8 shadow-xl space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-white/5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white font-mono">
                    Ethereum Sepolia Network
                  </span>
                </div>
                <span className="text-xs font-mono text-emerald-500 font-bold">
                  105.00% Solvency Ratio
                </span>
              </div>

              {/* Status Rows */}
              <div className="space-y-3 font-mono text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase">Sepolia Registry Contract</div>
                  <div className="font-bold text-slate-900 dark:text-white truncate">
                    0xA7b6b1981F3D55b7B4666d6E15B1713B49E7C770
                  </div>
                  <div className="text-[10px] text-[#26a69a]">Verified Contract Bytecode</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Latest Merkle Root Hash</div>
                    <div className="font-bold text-slate-900 dark:text-white text-xs truncate max-w-[200px] sm:max-w-[280px]">
                      0x7c94f18398e21a44c53872bb0129...
                    </div>
                  </div>
                  <span className="text-[10px] text-emerald-500 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">
                    Committed
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-white/5 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Cold Vault Multi-Sig</div>
                    <div className="font-bold text-slate-900 dark:text-white">85.4% of Total User Assets</div>
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-400">3 of 5 Keys Req.</span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400 text-[11px]">Audit: Merkle Tree Liabilities</span>
                <Link
                  to="/reserves"
                  className="text-[#26a69a] hover:underline flex items-center gap-1 font-bold text-[11px]"
                >
                  Inspect On-Chain Proofs <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 5. READY TO TRADE (Closing Section, Open & Seamless)        */}
      {/* ============================================================ */}
      <section className="relative z-10 max-w-4xl mx-auto px-6 py-24 text-center space-y-6">
        <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
          Ready to trade crypto with institutional precision?
        </h2>

        <p className="text-slate-600 dark:text-zinc-400 text-sm sm:text-base max-w-lg mx-auto leading-relaxed">
          Create an account in under 30 seconds with 100,000 USDT demo balance included. Access real-time spot and perpetual order books with zero deposit fees.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/signup"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-[#26a69a] hover:bg-[#208b81] text-white font-bold text-sm transition-all shadow-lg hover:shadow-[#26a69a]/25 active:scale-[0.98] cursor-pointer"
          >
            Create Free Account <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            to="/trade/BTC_USDT"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-semibold text-sm transition-colors shadow-xs"
          >
            Launch Trading Terminal
          </Link>

          <Link
            to="/learn"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-800 dark:text-zinc-200 font-semibold text-sm transition-colors border border-slate-200 dark:border-white/10"
          >
            Explore Learning Guides
          </Link>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 6. FOOTER (Clean Project Minimal Footer)                    */}
      {/* ============================================================ */}
      <footer className="border-t border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#07090b] text-slate-600 dark:text-zinc-400 text-xs py-12 px-6 lg:px-12 transition-colors">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center md:text-left">
            <div className="font-black text-slate-900 dark:text-white text-base">Obsidian</div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-md">
              High-performance cryptocurrency trading engine & cryptographic Sepolia Proof of Reserves project.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 font-semibold text-xs text-slate-700 dark:text-zinc-300">
            <Link to="/trade/BTC_USDT" className="hover:text-[#26a69a] transition-colors">Spot Terminal</Link>
            <Link to="/futures" className="hover:text-[#26a69a] transition-colors">Futures</Link>
            <Link to="/markets" className="hover:text-[#26a69a] transition-colors">Markets</Link>
            <Link to="/learn" className="hover:text-[#26a69a] transition-colors">Learning</Link>
            <Link to="/reserves" className="hover:text-[#26a69a] transition-colors">Proof of Reserves</Link>
            <Link to="/fees" className="hover:text-[#26a69a] transition-colors">Fees</Link>
          </div>
        </div>

        <div className="max-w-6xl mx-auto pt-6 mt-6 border-t border-slate-100 dark:border-white/5 text-center text-[11px] text-slate-400 dark:text-zinc-500 font-mono">
          Open-source demo & educational exchange project. Powered by Ethereum Sepolia testnet.
        </div>
      </footer>
    </div>
  );
}