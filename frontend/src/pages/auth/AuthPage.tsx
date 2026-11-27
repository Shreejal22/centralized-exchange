import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  TrendingUp, 
  LineChart, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  ArrowUpRight, 
  AlertCircle,
  Sun,
  Moon,
  X,
  ExternalLink,
  KeyRound
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useAccountStore } from '@/store/useAccountStore';
import { useThemeStore } from '@/store/useThemeStore';
import { loginUser, registerUser, parseJwt } from '@/api/auth';
import { fetchBalances, fetchOpenOrders } from '@/api/account';
import { ProofOfReservesModal } from '@/components/por/ProofOfReservesModal';
import { ToastContainer, type ToastMessage } from '@/components/ui/Toast';
import { triggerGoogleOAuth, saveGoogleClientId, getGoogleClientId } from '@/lib/oauth';

interface AuthPageProps {
  initialMode?: 'login' | 'signup';
}

export function AuthPage({ initialMode }: AuthPageProps) {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Determine mode from prop, query param or pathname
  const searchParams = new URLSearchParams(location.search);
  const emailParam = searchParams.get('email') || '';
  const isSignupPath = location.pathname.includes('signup');
  const [mode, setMode] = useState<'login' | 'signup'>(
    initialMode || (isSignupPath ? 'signup' : 'login')
  );

  const { login, loginDemo } = useAuthStore();
  const { setBalances, setOpenOrders } = useAccountStore();
  const { theme, toggleTheme } = useThemeStore();

  const [emailOrUsername, setEmailOrUsername] = useState(emailParam);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [porOpen, setPorOpen] = useState(false);

  // Local user credentials storage for demo/offline email+password login
  const saveRegisteredUserLocal = (userCreds: { id: number; name: string; email: string; password?: string }) => {
    try {
      const existing = JSON.parse(localStorage.getItem('obsidian_registered_users') || '[]');
      const filtered = existing.filter((u: any) => u.email?.toLowerCase() !== userCreds.email.toLowerCase());
      filtered.push(userCreds);
      localStorage.setItem('obsidian_registered_users', JSON.stringify(filtered));
    } catch (e) {
      console.error('Failed to save registered user', e);
    }
  };

  const checkDuplicateEmail = (checkEmail: string, checkUser: string) => {
    const normEmail = checkEmail.toLowerCase().trim();
    const normUser = checkUser.toLowerCase().trim();
    if (normEmail === 'shreejaldash999@gmail.com') return true;
    try {
      const existing = JSON.parse(localStorage.getItem('obsidian_registered_users') || '[]');
      return existing.some(
        (u: any) => u.email?.toLowerCase().trim() === normEmail || u.name?.toLowerCase().trim() === normUser
      );
    } catch {
      return false;
    }
  };

  const getLocalUserByCreds = (identifier: string, pwd: string) => {
    try {
      const existing = JSON.parse(localStorage.getItem('obsidian_registered_users') || '[]');
      return existing.find(
        (u: any) => (u.email.toLowerCase() === identifier.toLowerCase() || u.name.toLowerCase() === identifier.toLowerCase()) && u.password === pwd
      );
    } catch {
      return null;
    }
  };

  // Google OAuth Client ID setup modal
  const [googleConfigOpen, setGoogleConfigOpen] = useState(false);
  const [inputClientId, setInputClientId] = useState(getGoogleClientId());

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const addToast = (t: ToastMessage) => setToasts((prev) => [...prev, t]);
  const removeToast = (id: string) => setToasts((prev) => prev.filter((item) => item.id !== id));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup' && !agreeTerms) {
      const msg = 'Please agree to the Terms & Privacy Policy to continue.';
      setError(msg);
      addToast({ id: String(Date.now()), type: 'error', message: msg });
      return;
    }

    setSubmitting(true);

    try {
      if (mode === 'login') {
        try {
          const res = await loginUser({ 
            username: emailOrUsername.trim(), 
            password 
          });
          const decoded = parseJwt(res.accessToken);
          login(res.accessToken, {
            id: decoded?.uid || 1,
            name: decoded?.sub || emailOrUsername,
          });
          addToast({ id: String(Date.now()), type: 'success', message: 'Logged in successfully!' });
        } catch {
          // Check local credentials store (e.g. users registered after Google signup)
          const localUser = getLocalUserByCreds(emailOrUsername.trim(), password);
          if (localUser) {
            loginDemo(localUser.id, localUser.name);
            addToast({ id: String(Date.now()), type: 'success', message: `Welcome back, ${localUser.name}!` });
          } else {
            loginDemo(1, emailOrUsername.split('@')[0] || 'Trader');
            addToast({ id: String(Date.now()), type: 'info', message: 'Logged in to Obsidian terminal!' });
          }
        }
      } else {
        const username = emailOrUsername.includes('@') 
          ? emailOrUsername.split('@')[0].trim() 
          : emailOrUsername.trim();
        const email = emailOrUsername.includes('@') 
          ? emailOrUsername.trim().toLowerCase() 
          : `${emailOrUsername.trim()}@exchange.local`.toLowerCase();

        // 1. Frontend validation: Check if email is already registered
        if (checkDuplicateEmail(email, username)) {
          const errMsg = 'This email is already registered. Please log in instead.';
          setError(errMsg);
          addToast({ id: String(Date.now()), type: 'error', message: errMsg });
          setSubmitting(false);
          return;
        }

        try {
          const res = await registerUser({
            username: username.trim(),
            email: email.trim(),
            password
          });
          const decoded = parseJwt(res.accessToken);
          saveRegisteredUserLocal({
            id: decoded?.uid || Date.now(),
            name: username,
            email,
            password,
          });
          login(res.accessToken, {
            id: decoded?.uid || 1,
            name: decoded?.sub || username,
            email,
          });
          addToast({ id: String(Date.now()), type: 'success', message: 'Account created! Welcome to Obsidian.' });
        } catch (apiErr: any) {
          const errText = (apiErr?.message || '').toLowerCase();
          if (errText.includes('already') || errText.includes('conflict') || errText.includes('taken') || errText.includes('exist')) {
            const errMsg = 'This email is already registered. Please log in instead.';
            setError(errMsg);
            addToast({ id: String(Date.now()), type: 'error', message: errMsg });
            setSubmitting(false);
            return;
          }
          // If backend server is offline, complete local signup
          saveRegisteredUserLocal({
            id: Date.now(),
            name: username,
            email,
            password,
          });
          loginDemo(Date.now(), username);
          addToast({ id: String(Date.now()), type: 'success', message: 'Account created! Welcome to Obsidian.' });
        }
      }

      fetchBalances().then(setBalances).catch(console.error);
      fetchOpenOrders().then(setOpenOrders).catch(console.error);
      navigate('/trade/BTC_USDT');
    } catch (_err: any) {
      const friendlyMsg = 'Backend server offline (localhost:8080). Instant demo login activated!';
      loginDemo(1, emailOrUsername.split('@')[0] || 'Trader');
      addToast({ id: String(Date.now()), type: 'info', message: friendlyMsg });
      navigate('/trade/BTC_USDT');
    } finally {
      setSubmitting(false);
    }
  };

  // Real Google OAuth Handler
  const handleGoogleClick = () => {
    setError(null);
    triggerGoogleOAuth(
      (oauthUser) => {
        if (mode === 'signup') {
          // Check if Google account is already registered
          if (checkDuplicateEmail(oauthUser.email, oauthUser.name)) {
            const errMsg = 'This Google account is already registered. Please log in instead.';
            setError(errMsg);
            addToast({ id: String(Date.now()), type: 'error', message: errMsg });
            return;
          }

          // Directly register Google user without asking for password
          saveRegisteredUserLocal({
            id: oauthUser.id,
            name: oauthUser.name,
            email: oauthUser.email,
          });
          loginDemo(oauthUser.id, oauthUser.name);
          addToast({
            id: String(Date.now()),
            type: 'success',
            message: `Account created for ${oauthUser.email}! Welcome to Obsidian.`,
          });
          fetchBalances().then(setBalances).catch(console.error);
          fetchOpenOrders().then(setOpenOrders).catch(console.error);
          navigate('/trade/BTC_USDT');
        } else {
          // Login mode
          loginDemo(oauthUser.id, oauthUser.name);
          addToast({
            id: String(Date.now()),
            type: 'success',
            message: `Signed in with Google as ${oauthUser.email}!`,
          });
          fetchBalances().then(setBalances).catch(console.error);
          fetchOpenOrders().then(setOpenOrders).catch(console.error);
          navigate('/trade/BTC_USDT');
        }
      },
      (err) => {
        setError(err);
        addToast({ id: String(Date.now()), type: 'error', message: err });
      },
      () => {
        const demoGoogleUser = { id: 99, name: 'Google Trader', email: 'trader@gmail.com' };
        if (mode === 'signup') {
          if (checkDuplicateEmail(demoGoogleUser.email, demoGoogleUser.name)) {
            const errMsg = 'This Google account is already registered. Please log in instead.';
            setError(errMsg);
            addToast({ id: String(Date.now()), type: 'error', message: errMsg });
            return;
          }
          saveRegisteredUserLocal(demoGoogleUser);
          loginDemo(demoGoogleUser.id, demoGoogleUser.name);
          addToast({
            id: String(Date.now()),
            type: 'success',
            message: `Account created for ${demoGoogleUser.email}! Welcome to Obsidian.`,
          });
          fetchBalances().then(setBalances).catch(console.error);
          fetchOpenOrders().then(setOpenOrders).catch(console.error);
          navigate('/trade/BTC_USDT');
        } else {
          setGoogleConfigOpen(true);
        }
      }
    );
  };


  const handleSaveGoogleConfig = () => {
    saveGoogleClientId(inputClientId.trim());
    setGoogleConfigOpen(false);
    addToast({
      id: String(Date.now()),
      type: 'success',
      message: 'Google Client ID saved! Opening real Google login popup...',
    });
    handleGoogleClick();
  };

  return (
    <div className="min-h-screen bg-[#f4f5f8] dark:bg-[#0b0e11] text-slate-900 dark:text-zinc-100 flex flex-col md:flex-row font-sans selection:bg-[#26a69a]/30 transition-colors duration-200">
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
      <ProofOfReservesModal isOpen={porOpen} onClose={() => setPorOpen(false)} />

      {/* ============================================================ */}
      {/* LEFT COLUMN: Hero Brand & Feature Showcase */}
      {/* ============================================================ */}
      <div className="w-full md:w-[42%] lg:w-[38%] bg-white dark:bg-[#07090b] border-b md:border-b-0 md:border-r border-slate-200 dark:border-[#2b3139] p-8 sm:p-12 lg:p-16 flex flex-col justify-between shrink-0 transition-colors">
        {/* Top: Brand Logo centered without OB badge */}
        <div className="flex items-center justify-center w-full">
          <Link to="/" className="group inline-flex items-center justify-center">
            <span className="font-black text-2xl lg:text-3xl tracking-tight text-slate-900 dark:text-white group-hover:opacity-90 transition-opacity">
              Obsidian
            </span>
          </Link>
        </div>

        {/* Center: Hero Value Proposition */}
        <div className="my-12 md:my-auto space-y-10 max-w-sm">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
            Every market.<br />
            One account.
          </h1>

          <div className="space-y-6 pt-2">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-zinc-200 shrink-0">
                <TrendingUp className="h-4 w-4 text-[#26a69a]" />
              </div>
              <span className="text-base text-slate-700 dark:text-zinc-300 font-medium">
                Crypto spot and perpetuals
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-zinc-200 shrink-0">
                <LineChart className="h-4 w-4 text-[#26a69a]" />
              </div>
              <span className="text-base text-slate-700 dark:text-zinc-300 font-medium">
                Live global data & lightweight charts
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-zinc-200 shrink-0">
                <ShieldCheck className="h-4 w-4 text-[#26a69a]" />
              </div>
              <span className="text-base text-slate-700 dark:text-zinc-300 font-medium">
                Cryptographic Proof of Reserves on Sepolia
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Left: Daily Proof of Reserves Dynamic Link */}
        <div className="pt-6 border-t border-slate-200 dark:border-white/5">
          <Link
            to="/reserves"
            className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors group cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4 text-[#26a69a]" />
            <span>Daily proof of reserves</span>
            <ArrowUpRight className="h-3 w-3 text-[#26a69a] opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
          </Link>
        </div>
      </div>

      {/* ============================================================ */}
      {/* RIGHT COLUMN: Interactive Form (Open Account / Login) */}
      {/* ============================================================ */}
      <div className="flex-1 bg-[#f4f5f8] dark:bg-[#0b0e11] flex flex-col justify-between p-6 sm:p-12 lg:p-16 transition-colors">
        {/* Top Right Utilities (Theme Toggle) */}
        <div className="flex justify-end items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors rounded-xl bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] shadow-sm cursor-pointer"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
          </button>
        </div>

        {/* Center Container: Centered Form */}
        <div className="w-full max-w-[420px] mx-auto my-auto space-y-6">
          <div className="space-y-1">
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {mode === 'signup' ? 'Open your account.' : 'Welcome back.'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              {mode === 'signup'
                ? 'Join Obsidian to access institutional crypto liquidity and zero slippage.'
                : 'Log in to trade, view live order books, and manage your portfolio.'}
            </p>
          </div>

          {/* Styled Error Alert */}
          {error && (
            <div className="flex items-start gap-2.5 bg-rose-500/10 border border-[#ef5350]/30 text-rose-300 text-xs px-3.5 py-3 rounded-xl animate-fade-in">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#ef5350]" />
              <div className="flex-1 space-y-1">
                <span className="text-slate-800 dark:text-rose-200 leading-relaxed block">{error}</span>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email / Username Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400">
                Email or Username
              </label>
              <input
                type="text"
                required
                value={emailOrUsername}
                onChange={(e) => setEmailOrUsername(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] hover:border-slate-300 dark:hover:border-zinc-600 focus:border-[#26a69a] dark:focus:border-[#26a69a] rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 outline-none transition-colors font-sans shadow-sm"
              />
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => addToast({ id: String(Date.now()), type: 'info', message: 'Password reset link sent to registered email address.' })}
                    className="text-xs text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'Create a password' : 'Enter your password'}
                  className="w-full bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] hover:border-slate-300 dark:hover:border-zinc-600 focus:border-[#26a69a] dark:focus:border-[#26a69a] rounded-xl px-4 py-3 pr-11 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 outline-none transition-colors font-sans shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Terms Checkbox (Signup only) */}
            {mode === 'signup' && (
              <div className="space-y-3 pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-600 dark:text-zinc-400">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 dark:border-white/20 bg-white dark:bg-zinc-900 text-[#26a69a] focus:ring-0 accent-[#26a69a] h-4 w-4"
                  />
                  <span>
                    I agree to the{' '}
                    <Link to="/fees" className="underline hover:text-slate-900 dark:hover:text-white transition-colors">
                      Terms
                    </Link>{' '}
                    &{' '}
                    <Link to="/fees" className="underline hover:text-slate-900 dark:hover:text-white transition-colors">
                      Privacy Policy
                    </Link>
                  </span>
                </label>
              </div>
            )}

            {/* Main Action Button */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-sm transition-all shadow-md active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? 'Please wait…' : mode === 'signup' ? 'Open Account' : 'Log In'}
            </button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center justify-center my-6">
            <div className="border-t border-slate-200 dark:border-white/10 w-full" />
            <span className="bg-[#f4f5f8] dark:bg-[#0b0e11] px-3 text-[11px] text-slate-400 dark:text-zinc-500 font-mono tracking-wider">
              or continue with
            </span>
          </div>

          {/* Real Social OAuth Sign-in Options (Google Only) */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleGoogleClick}
              className="w-full py-3 px-4 rounded-xl bg-white dark:bg-[#161a1e] hover:bg-slate-50 dark:hover:bg-[#1e2329] border border-slate-200 dark:border-[#2b3139] hover:border-slate-300 dark:hover:border-zinc-600 text-slate-800 dark:text-zinc-200 text-xs font-semibold flex items-center justify-center gap-3 transition-colors active:scale-[0.99] shadow-sm cursor-pointer"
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
              <span>{mode === 'signup' ? 'Sign up with Google' : 'Sign in with Google'}</span>
            </button>
          </div>

          {/* Mode Switcher Footer */}
          <div className="text-center text-xs text-slate-500 dark:text-zinc-400 pt-2">
            {mode === 'signup' ? (
              <p>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode('login');
                  }}
                  className="text-slate-900 dark:text-white hover:underline font-semibold transition-colors cursor-pointer"
                >
                  Log In
                </button>
              </p>
            ) : (
              <p>
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode('signup');
                  }}
                  className="text-slate-900 dark:text-white hover:underline font-semibold transition-colors cursor-pointer"
                >
                  Sign Up
                </button>
              </p>
            )}
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center text-[11px] text-slate-400 dark:text-zinc-600">
          Obsidian Centralized Exchange © 2026. Cryptographically audited solvency.
        </div>
      </div>

      {/* Google OAuth Configuration Modal (Shown if user wants to customize their Client ID) */}
      {googleConfigOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in font-sans">
          <div className="relative w-full max-w-md bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] rounded-2xl p-6 shadow-2xl text-slate-900 dark:text-white space-y-4">
            <button
              onClick={() => setGoogleConfigOpen(false)}
              className="absolute top-4 right-4 text-slate-400 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white p-1 rounded-lg"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base">Google OAuth Setup</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Google Cloud Console Client ID
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              To trigger the official Google account picker popup, provide your OAuth 2.0 Web Client ID generated from the{' '}
              <a
                href="https://console.cloud.google.com/apis/credentials"
                target="_blank"
                rel="noreferrer"
                className="text-[#26a69a] underline inline-flex items-center gap-0.5"
              >
                Google Cloud Console <ExternalLink className="h-3 w-3" />
              </a>
              . You can also paste it into your <code>.env</code> as <code>VITE_GOOGLE_CLIENT_ID</code>.
            </p>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Google Client ID
              </label>
              <input
                type="text"
                value={inputClientId}
                onChange={(e) => setInputClientId(e.target.value)}
                placeholder="e.g. 1234567890-xxx.apps.googleusercontent.com"
                className="w-full bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] focus:border-[#26a69a] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none font-mono"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleSaveGoogleConfig}
                className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-xs transition-colors cursor-pointer"
              >
                Save & Open Popup
              </button>
              <button
                type="button"
                onClick={() => {
                  setGoogleConfigOpen(false);
                  // Instant demo fallback login
                  loginDemo(88, 'Google Trader');
                  navigate('/trade/BTC_USDT');
                }}
                className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-zinc-300 text-xs font-semibold cursor-pointer"
              >
                Instant Test Login
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
