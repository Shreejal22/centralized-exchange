import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Wallet, 
  LogOut, 
  ArrowDownRight, 
  ChevronDown,
  Sun,
  Moon,
  User as UserIcon
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useAccountStore } from '@/store/useAccountStore';
import { useThemeStore } from '@/store/useThemeStore';
import { DepositModal } from '@/components/wallet/DepositModal';

export function Navbar() {
  const location = useLocation();
  const pathname = location.pathname;

  const { isAuthenticated, userId, user, logout } = useAuthStore();
  const { balances } = useAccountStore();
  const { theme, toggleTheme } = useThemeStore();

  const [depositOpen, setDepositOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close user dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [userMenuOpen]);

  const totalUSDT = balances.find((b) => b.asset === 'USDT')?.total ?? 0;

  const navLinks = [
    { name: 'Spot', href: '/trade/BTC_USDT', active: pathname.startsWith('/trade') && !location.search.includes('type=futures') },
    { name: 'Futures', href: '/futures', active: pathname.startsWith('/futures') || (pathname.startsWith('/trade') && location.search.includes('type=futures')) },
    { name: 'Markets', href: '/markets', active: pathname === '/markets' },
    { name: 'Earn', href: '/earn', active: pathname === '/earn' },
    { name: 'Learn', href: '/learn', active: pathname === '/learn' },
    { name: 'Solvency (PoR)', href: '/reserves', active: pathname === '/reserves' || pathname === '/solvency' },
    { name: 'Fees', href: '/fees', active: pathname === '/fees' },
  ];

  return (
    <>
      <DepositModal isOpen={depositOpen} onClose={() => setDepositOpen(false)} />

      <nav className="relative h-14 border-b border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#0b0e11] flex items-center justify-between px-4 lg:px-8 shrink-0 z-50 select-none transition-colors duration-200">
        {/* Left Side: Brand Logo */}
        <div className="flex items-center min-w-[120px]">
          <Link
            to="/"
            className="flex items-center group transition-opacity hover:opacity-90"
          >
            <span className="font-black text-xl lg:text-2xl tracking-tight text-slate-900 dark:text-white">
              Obsidian
            </span>
          </Link>
        </div>

        {/* Center: Primary Nav Links (Centered like Backpack) */}
        <div className="hidden md:flex items-center justify-center gap-1 lg:gap-2 text-xs font-medium">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.href}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                link.active
                  ? 'text-slate-900 dark:text-white bg-slate-100 dark:bg-white/10 font-semibold'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.04]'
              }`}
            >
              {link.name}
            </Link>
          ))}
        </div>

        {/* Right Side: Theme Toggle + Auth Controls */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-[120px] justify-end">
          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-1.5 rounded-lg text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#161a1e] border border-transparent hover:border-slate-200 dark:hover:border-[#2b3139] transition-colors cursor-pointer mr-1"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-600" />
            )}
          </button>

          {/* Authenticated Controls */}
          {isAuthenticated ? (
            <>
              {/* Deposit Button */}
              <button
                type="button"
                onClick={() => setDepositOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-semibold text-xs transition-colors shadow-sm active:scale-[0.98] cursor-pointer"
              >
                <ArrowDownRight className="h-3.5 w-3.5" />
                <span>Deposit</span>
              </button>

              {/* Wallet Balance Widget */}
              <div
                onClick={() => setDepositOpen(true)}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#161a1e] hover:bg-slate-200 dark:hover:bg-white/5 border border-slate-200 dark:border-[#2b3139] text-xs font-mono text-slate-700 dark:text-zinc-300 cursor-pointer transition-colors"
                title="Wallet Balance"
              >
                <Wallet className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
                <span className="text-slate-900 dark:text-zinc-100 font-semibold">
                  ${totalUSDT.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </span>
              </div>

              <div className="h-4 w-px bg-slate-200 dark:bg-white/10 hidden sm:block" />

              {/* User Profile Dropdown */}
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-[#2b3139] text-xs text-slate-900 dark:text-zinc-200 cursor-pointer transition-colors"
                >
                  <div className="h-5 w-5 rounded-full bg-[#26a69a]/20 text-[#26a69a] flex items-center justify-center font-bold text-[10px]">
                    {user?.name?.[0]?.toUpperCase() || <UserIcon className="h-3 w-3" />}
                  </div>
                  <span className="font-semibold truncate max-w-[110px]">
                    {user?.name || `User ${userId}`}
                  </span>
                  <ChevronDown className="h-3 w-3 text-slate-400 dark:text-zinc-500" />
                </button>

                {userMenuOpen && (
                  <div
                    className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-xl p-1.5 shadow-2xl z-[100] text-xs font-sans flex flex-col gap-1 ring-1 ring-black/5"
                  >
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-white/5">
                      <span className="block font-bold text-slate-900 dark:text-white truncate">
                        {user?.name}
                      </span>
                      <span className="block text-[10px] text-slate-400 dark:text-zinc-500 font-mono truncate">
                        {user?.email || `UID: ${userId}`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setDepositOpen(true);
                      }}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white transition-colors text-left cursor-pointer"
                    >
                      <Wallet className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span>Assets & Balances</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-rose-500 hover:bg-rose-500/10 font-semibold transition-colors text-left cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5 shrink-0" />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Backpack-style Log in & Sign up buttons */
            <div className="flex items-center gap-2 sm:gap-2.5">
              <Link
                to="/login"
                className="px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="px-4 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-semibold text-xs sm:text-sm transition-all active:scale-[0.98] shadow-xs cursor-pointer whitespace-nowrap"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </nav>
    </>
  );
}
