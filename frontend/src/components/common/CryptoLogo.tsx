interface CryptoLogoProps {
  symbol: string;
  size?: number;
  className?: string;
}

export function CryptoLogo({ symbol, size = 24, className = '' }: CryptoLogoProps) {
  // Normalize symbol to extract base token if pair is passed (e.g. "BTC_USDT" -> "BTC", "SOL-PERP" -> "SOL")
  let clean = (symbol || '').toUpperCase().trim();
  if (clean.includes('_')) {
    clean = clean.split('_')[0];
  } else if (clean.includes('-')) {
    clean = clean.split('-')[0];
  } else if (clean.includes('/')) {
    clean = clean.split('/')[0];
  }

  const dim = `${size}px`;

  switch (clean) {
    case 'BTC':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#F7931A" />
          <path
            d="M23.189 14.02c.314-2.096-1.283-3.223-3.465-3.975l.708-2.84-1.728-.43-.69 2.765c-.454-.114-.922-.221-1.387-.327l.695-2.784-1.727-.43-.708 2.839c-.376-.086-.745-.17-1.103-.258l.002-.007-2.384-.595-.46 1.846s1.283.294 1.256.312c.7.175.826.638.805 1.006l-.806 3.235c.048.012.11.03.18.057l-.183-.045-1.13 4.532c-.086.212-.303.532-.793.41.018.025-1.256-.314-1.256-.314l-.858 1.978 2.25.561c.418.105.828.214 1.231.319l-.715 2.872 1.727.43.708-2.84c.472.128.93.247 1.378.358l-.705 2.827 1.728.43.715-2.866c2.948.558 5.164.333 6.097-2.333.752-2.146-.037-3.384-1.587-4.192 1.129-.26 1.98-1.003 2.208-2.538zm-3.95 5.537c-.535 2.146-4.152.986-5.325.694l.95-3.81c1.173.292 4.929.872 4.375 3.116zm.536-5.565c-.488 1.954-3.502.961-4.48.718l.862-3.454c.978.243 4.128.7 3.618 2.736z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'ETH':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#627EEA" />
          <path
            d="M16.498 4v8.87l7.497 3.35L16.498 4z"
            fill="#FFFFFF"
            fillOpacity="0.6"
          />
          <path d="M16.498 4L9 16.22l7.498-3.35V4z" fill="#FFFFFF" />
          <path
            d="M16.498 21.968v6.027L24 17.616l-7.502 4.352z"
            fill="#FFFFFF"
            fillOpacity="0.6"
          />
          <path
            d="M16.498 27.995v-6.027L9 17.616l7.498 10.379z"
            fill="#FFFFFF"
          />
          <path
            d="M16.498 20.573l7.497-4.353-7.497-3.348v7.701z"
            fill="#FFFFFF"
            fillOpacity="0.2"
          />
          <path
            d="M9 16.22l7.498 4.353v-7.701L9 16.22z"
            fill="#FFFFFF"
            fillOpacity="0.6"
          />
        </svg>
      );

    case 'SOL':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#000000" />
          <defs>
            <linearGradient id="solGrad" x1="6" y1="6" x2="26" y2="26" gradientUnits="userSpaceOnUse">
              <stop stopColor="#00FFA3" />
              <stop offset="1" stopColor="#DC1FFF" />
            </linearGradient>
          </defs>
          <path
            d="M8.2 21.8a.7.7 0 0 1 .5-.2h14.6a.4.4 0 0 1 .3.7l-2.4 2.4a.7.7 0 0 1-.5.2H6.1a.4.4 0 0 1-.3-.7l2.4-2.4zm0-9.6a.7.7 0 0 1 .5-.2h14.6a.4.4 0 0 1 .3.7l-2.4 2.4a.7.7 0 0 1-.5.2H6.1a.4.4 0 0 1-.3-.7l2.4-2.4zm12.5-4.8a.7.7 0 0 1-.5-.2H5.6a.4.4 0 0 1-.3-.7L7.7 4.1a.7.7 0 0 1 .5-.2h14.6a.4.4 0 0 1 .3.7l-2.4 2.4z"
            fill="url(#solGrad)"
          />
        </svg>
      );

    case 'USDT':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#26A17B" />
          <path
            d="M17.922 17.383c-.11.008-.68.04-1.922.04-1.038 0-1.741-.032-1.922-.04-4.22-.193-7.37-1.026-7.37-2.032 0-1.005 3.15-1.839 7.37-2.032v3.25c.184.013.896.05 1.932.05 1.218 0 1.798-.037 1.912-.05v-3.25c4.215.193 7.36 1.027 7.36 2.032 0 1.006-3.145 1.839-7.36 2.032v-.008zm0-4.327v-2.73h5.664V7.5H8.414v2.826h5.664v2.73C9.37 13.27 6 14.394 6 15.719c0 1.325 3.37 2.449 8.078 2.668v7.113h3.844v-7.113c4.703-.22 8.078-1.343 8.078-2.668 0-1.325-3.375-2.45-8.078-2.668z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'USD':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#1E40AF" />
          {/* Stripes */}
          <path d="M0 16h32v3.2H0zm0 6.4h32v3.2H0zm0 6.4h32V32H0z" fill="#DC2626" />
          <path d="M0 16h32v-3.2H0zm0-6.4h32v-3.2H0z" fill="#DC2626" />
          <rect x="0" y="0" width="16" height="16" fill="#1D4ED8" />
          <circle cx="8" cy="8" r="4" fill="#FFFFFF" />
          <path
            d="M8 5.5v5M6.5 6.8h2.3a.9.9 0 0 1 0 1.8H7.2a.9.9 0 0 0 0 1.8H9.5"
            stroke="#1D4ED8"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'BP':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#E53935" />
          <path
            d="M10 9h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2z"
            fill="#FFFFFF"
          />
          <path
            d="M13 7h6a2 2 0 0 1 2 2v1h-10V9a2 2 0 0 1 2-2z"
            fill="#C62828"
          />
          <path
            d="M12 13h8v6h-8v-6z"
            fill="#E53935"
          />
        </svg>
      );

    case 'BNB':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#F3BA2F" />
          <path
            d="M16 6.5l3.2 3.2-5.4 5.4-3.2-3.2L16 6.5zm5.3 5.3l3.2 3.2-3.2 3.2-3.2-3.2 3.2-3.2zm-10.6 0l3.2 3.2-3.2 3.2-3.2-3.2 3.2-3.2zm5.3 5.3l3.2 3.2-3.2 3.2-3.2-3.2 3.2-3.2zm-5.4 5.4l5.4 5.4 5.4-5.4-3.2-3.2-2.2 2.2-2.2-2.2-3.2 3.2z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'XRP':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#23292F" />
          <path
            d="M23.8 8h2.6l-6.8 6.7 3.5 3.5-2.6 2.6-3.5-3.5-3.5 3.5-2.6-2.6 3.5-3.5L7.6 8h2.6l5.5 5.4L21.2 8h2.6zM8.2 24h-2.6l6.8-6.7-3.5-3.5 2.6-2.6 3.5 3.5 3.5-3.5 2.6 2.6-3.5 3.5L24.4 24h-2.6l-5.5-5.4L10.8 24H8.2z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'DOGE':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#C2A633" />
          <path
            d="M12 9h5.5c4 0 7 2.8 7 7s-3 7-7 7H12V9zm3.5 3v3H11v2h4.5v3H17c2.5 0 4-1.5 4-4s-1.5-4-4-4h-1.5z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'ADA':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#0033AD" />
          <circle cx="16" cy="16" r="3.5" fill="#FFFFFF" />
          <circle cx="16" cy="7.5" r="1.5" fill="#FFFFFF" />
          <circle cx="16" cy="24.5" r="1.5" fill="#FFFFFF" />
          <circle cx="7.5" cy="16" r="1.5" fill="#FFFFFF" />
          <circle cx="24.5" cy="16" r="1.5" fill="#FFFFFF" />
          <circle cx="10" cy="10" r="1.2" fill="#FFFFFF" />
          <circle cx="22" cy="10" r="1.2" fill="#FFFFFF" />
          <circle cx="10" cy="22" r="1.2" fill="#FFFFFF" />
          <circle cx="22" cy="22" r="1.2" fill="#FFFFFF" />
        </svg>
      );

    case 'AVAX':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#E84142" />
          <path
            d="M17.5 7.5a1.8 1.8 0 0 0-3 0L7.2 21.8c-.7 1.2.2 2.7 1.6 2.7h14.4c1.4 0 2.3-1.5 1.6-2.7L17.5 7.5zm-1.5 4.5l5.5 10H10.5l5.5-10z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'LINK':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#375BD2" />
          <path
            d="M16 6.5l8.2 4.8v9.4L16 25.5l-8.2-4.8v-9.4L16 6.5zm4.8 5.6L16 9.3l-4.8 2.8v5.8L16 20.7l4.8-2.8v-5.8z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'SUI':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#4DA2FF" />
          <path
            d="M16 6c-3 5-7 10-7 14a7 7 0 0 0 14 0c0-4-4-9-7-14z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'NEAR':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#000000" />
          <path
            d="M9 22.5V9.5l6.5 9.5 1.5-1.5-5.5-8h2.5l5 7V9.5h3v13l-6.5-9.5-1.5 1.5 5.5 8h-2.5l-5-7v7H9z"
            fill="#00FFA3"
          />
        </svg>
      );

    case 'DOT':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#E6007A" />
          <circle cx="16" cy="16" r="5" fill="#FFFFFF" />
          <circle cx="16" cy="7" r="2" fill="#FFFFFF" />
          <circle cx="16" cy="25" r="2" fill="#FFFFFF" />
        </svg>
      );

    case 'POL':
    case 'MATIC':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#8247E5" />
          <path
            d="M20.5 12a3.5 3.5 0 0 0-3.5 3.5v1a1.5 1.5 0 0 1-1.5 1.5 1.5 1.5 0 0 1-1.5-1.5v-1A3.5 3.5 0 0 0 10.5 12 3.5 3.5 0 0 0 7 15.5v1A3.5 3.5 0 0 0 10.5 20a3.5 3.5 0 0 0 3.5-3.5v-1a1.5 1.5 0 0 1 1.5-1.5 1.5 1.5 0 0 1 1.5 1.5v1a3.5 3.5 0 0 0 3.5 3.5 3.5 3.5 0 0 0 3.5-3.5v-1a3.5 3.5 0 0 0-3.5-3.5z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'ARB':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#28A0F0" />
          <path
            d="M16 7l8 14.5h-4.5L16 15l-3.5 6.5H8L16 7z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'OP':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#FF0420" />
          <text
            x="16"
            y="21"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="14"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            OP
          </text>
        </svg>
      );

    case 'PEPE':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#46934A" />
          <circle cx="12" cy="12" r="4.5" fill="#FFFFFF" />
          <circle cx="20" cy="12" r="4.5" fill="#FFFFFF" />
          <circle cx="12" cy="12" r="2" fill="#000000" />
          <circle cx="20" cy="12" r="2" fill="#000000" />
          <path
            d="M9 19c2 3 12 3 14 0"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'SHIB':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#FFA409" />
          <path
            d="M8 10l3 6-3 6 8 3 8-3-3-6 3-6-8 2-8-2z"
            fill="#FFFFFF"
          />
          <circle cx="13" cy="16" r="1.5" fill="#000000" />
          <circle cx="19" cy="16" r="1.5" fill="#000000" />
        </svg>
      );

    case 'LTC':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#345D9D" />
          <path
            d="M13 8h3v9.5l4-1.2-.5 2.2-3.5 1V24H13v-3.3l-2.5.8-.5-2.2 3-.9V8z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'ATOM':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#2E3148" />
          <circle cx="16" cy="16" r="3" fill="#FFFFFF" />
          <ellipse cx="16" cy="16" rx="10" ry="4" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
          <ellipse cx="16" cy="16" rx="10" ry="4" transform="rotate(60 16 16)" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
          <ellipse cx="16" cy="16" rx="10" ry="4" transform="rotate(120 16 16)" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
        </svg>
      );

    case 'APT':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#1E1E1E" />
          <path
            d="M16 8l7 14h-3.5l-3.5-7-3.5 7H9l7-14z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'HYPE':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#19D395" />
          <path
            d="M10 8h3v6h6V8h3v16h-3v-7h-6v7h-3V8z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'MET':
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`shrink-0 rounded-full ${className}`}
        >
          <circle cx="16" cy="16" r="16" fill="#E2572C" />
          <circle cx="16" cy="16" r="6" fill="#FFFFFF" />
          <circle cx="16" cy="16" r="3" fill="#E2572C" />
        </svg>
      );

    default:
      return (
        <div
          style={{ width: dim, height: dim }}
          className={`rounded-full bg-slate-200 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 font-black flex items-center justify-center text-[10px] shrink-0 border border-slate-300 dark:border-white/10 ${className}`}
        >
          {clean.slice(0, 3)}
        </div>
      );
  }
}
