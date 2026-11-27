import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Lock, User, Mail, AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { loginUser, registerUser, parseJwt } from '@/api/auth';
import { fetchBalances, fetchOpenOrders } from '@/api/account';
import { useAccountStore } from '@/store/useAccountStore';
import { triggerGoogleOAuth } from '@/lib/oauth';

export function AuthModal() {
  const { authModalOpen, authModalMode, closeAuthModal, openAuthModal, login, loginDemo } = useAuthStore();
  const { setBalances, setOpenOrders } = useAccountStore();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setError(null);
  }, [authModalMode, authModalOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    if (authModalOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (authModalMode === 'login') {
        const res = await loginUser({ username, password });
        const decoded = parseJwt(res.accessToken);
        login(res.accessToken, {
          id: decoded?.uid || 1,
          name: decoded?.sub || username,
        });
      } else {
        const res = await registerUser({ username, email, password });
        const decoded = parseJwt(res.accessToken);
        login(res.accessToken, {
          id: decoded?.uid || 1,
          name: decoded?.sub || username,
          email,
        });
      }

      // Refresh account balances and open orders after login
      fetchBalances().then(setBalances).catch(console.error);
      fetchOpenOrders().then(setOpenOrders).catch(console.error);
      closeAuthModal();
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSelect = async (username: string) => {
    try {
      setSubmitting(true);
      setError(null);
      const res = await loginUser({ username, password: 'Password123!' });
      const decoded = parseJwt(res.accessToken);
      login(res.accessToken, {
        id: decoded?.uid || (username === 'testuser' ? 1 : 2),
        name: decoded?.sub || username,
      });
      fetchBalances().then(setBalances).catch(console.error);
      fetchOpenOrders().then(setOpenOrders).catch(console.error);
      closeAuthModal();
    } catch {
      loginDemo(username === 'testuser' ? 1 : 2, username === 'testuser' ? 'User 1 (testuser)' : 'User 2 (testuser2)');
      fetchBalances().then(setBalances).catch(console.error);
      fetchOpenOrders().then(setOpenOrders).catch(console.error);
      closeAuthModal();
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = () => {
    setError(null);
    triggerGoogleOAuth(
      (oauthUser) => {
        loginDemo(oauthUser.id, oauthUser.name);
        fetchBalances().then(setBalances).catch(console.error);
        fetchOpenOrders().then(setOpenOrders).catch(console.error);
        closeAuthModal();
      },
      (err) => {
        setError(err);
      },
      () => {
        loginDemo(1, 'Google Trader');
        fetchBalances().then(setBalances).catch(console.error);
        fetchOpenOrders().then(setOpenOrders).catch(console.error);
        closeAuthModal();
      }
    );
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div
        className="relative w-full max-w-md bg-[#0c0c0e] border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col gap-5 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="absolute top-5 right-5 text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-white/[0.06] transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-zinc-900 border border-white/15 flex items-center justify-center font-black text-xs text-zinc-100 shadow-sm">
              <span className="text-xs font-mono font-bold tracking-tighter">OB</span>
            </div>
            <span className="font-extrabold text-lg tracking-tight text-white">
              Obsidian
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            {authModalMode === 'login'
              ? 'Log in to start trading and managing your orders'
              : 'Create an account to receive 1 BTC & 100,000 USDT test funds'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-zinc-900/60 p-1 rounded-xl text-xs font-semibold border border-white/5">
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className={`flex-1 py-2 rounded-lg transition-colors ${
              authModalMode === 'login'
                ? 'bg-white/10 text-white font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('register')}
            className={`flex-1 py-2 rounded-lg transition-colors ${
              authModalMode === 'register'
                ? 'bg-white/10 text-white font-semibold'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="flex items-start gap-2 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs px-3 py-2.5 rounded-lg">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1">Username</label>
            <div className="flex items-center gap-2 bg-[#111114] border border-white/10 focus-within:border-zinc-500 rounded-lg px-3 py-2 text-sm transition-colors">
              <User className="h-4 w-4 text-zinc-500 shrink-0" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. trader123"
                className="bg-transparent text-white text-xs w-full outline-none placeholder:text-zinc-600 font-sans"
              />
            </div>
          </div>

          {authModalMode === 'register' && (
            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">Email</label>
              <div className="flex items-center gap-2 bg-[#111114] border border-white/10 focus-within:border-zinc-500 rounded-lg px-3 py-2 text-sm transition-colors">
                <Mail className="h-4 w-4 text-zinc-500 shrink-0" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="bg-transparent text-white text-xs w-full outline-none placeholder:text-zinc-600 font-sans"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1">Password</label>
            <div className="flex items-center gap-2 bg-[#111114] border border-white/10 focus-within:border-zinc-500 rounded-lg px-3 py-2 text-sm transition-colors">
              <Lock className="h-4 w-4 text-zinc-500 shrink-0" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={authModalMode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                className="bg-transparent text-white text-xs w-full outline-none placeholder:text-zinc-600 font-sans"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full py-2.5 rounded-lg bg-white hover:bg-zinc-200 text-black font-semibold text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm active:scale-[0.99] cursor-pointer"
          >
            {submitting ? 'Please wait…' : authModalMode === 'login' ? 'Log In to Terminal' : 'Create Account'}
          </button>
        </form>

        {/* Google OAuth Option */}
        <div className="flex flex-col gap-2.5">
          <div className="relative flex items-center justify-center">
            <div className="border-t border-white/10 w-full" />
            <span className="bg-[#0c0c0e] px-2 text-[10px] text-zinc-500 font-mono">
              or continue with
            </span>
          </div>

          <button
            type="button"
            onClick={handleGoogleClick}
            className="w-full py-2.5 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 text-xs font-semibold text-zinc-200 hover:text-white flex items-center justify-center gap-2.5 transition-colors shadow-sm cursor-pointer"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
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
            <span>Continue with Google</span>
          </button>
        </div>

        {/* Demo Fast Track */}
        <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span className="font-semibold text-zinc-300">
              Quick Demo Accounts:
            </span>
            <span className="text-[10px] text-zinc-500">1-click test trading</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleDemoSelect('testuser')}
              className="py-2 px-3 rounded-lg bg-[#111114] hover:bg-white/5 border border-white/10 text-xs font-mono text-zinc-300 hover:text-white transition-colors text-left flex flex-col shadow-sm"
            >
              <span className="font-bold text-white">
                testuser
              </span>
              <span className="text-[10px] text-emerald-400 font-sans">Buyer account</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemoSelect('testuser2')}
              className="py-2 px-3 rounded-lg bg-[#111114] hover:bg-white/5 border border-white/10 text-xs font-mono text-zinc-300 hover:text-white transition-colors text-left flex flex-col shadow-sm"
            >
              <span className="font-bold text-white">
                testuser2
              </span>
              <span className="text-[10px] text-rose-400 font-sans">Seller account</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
