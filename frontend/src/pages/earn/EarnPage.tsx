import { Link } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';

export function EarnPage() {
  return (
    <div className="min-h-screen bg-[#0b0e11] text-white flex flex-col font-sans transition-colors duration-400">
      <Navbar />

      {/* Hero Section: Full Photo Background with Centered Content Overlaid (Backpack Style) */}
      <section className="relative w-full flex-1 min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-4 overflow-hidden select-none">
        {/* Full Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0"
          style={{ backgroundImage: `url('/images/earn-growth.jpg')` }}
        >
          {/* Atmospheric overlay to make photo deep, rich, and text crystal clear without white washout */}
          <div className="absolute inset-0 bg-black/35" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/15 to-black/70" />
        </div>

        {/* Content Overlaid Directly Over The Photo */}
        <div className="relative z-10 flex flex-col items-center text-center gap-5 max-w-4xl mx-auto py-16 px-4">
          <span className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-emerald-400 drop-shadow-sm">
            Earn
          </span>

          <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight text-white leading-[1.05] drop-shadow-lg">
            Put idle money to work
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-white/90 max-w-xl mx-auto leading-relaxed drop-shadow-md">
            Lend your dollars and crypto. They keep earning, even while they back your trades.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/login"
              className="px-8 py-3.5 rounded-full bg-white text-black hover:bg-zinc-200 font-semibold text-sm transition-all shadow-2xl active:scale-[0.98] cursor-pointer"
            >
              Start earning
            </Link>
            <Link
              to="/learn"
              className="px-8 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-sm transition-all backdrop-blur-sm shadow-xl active:scale-[0.98] cursor-pointer"
            >
              Learn
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
