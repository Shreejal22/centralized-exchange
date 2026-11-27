import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowRight, 
  Zap, 
  Target, 
  CheckCircle2, 
  XCircle, 
  ChevronDown, 
  Wallet,
  Key,
  Lock,
  Scale,
  Coins
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question: 'Which order type guarantees immediate execution at the best currently available price?',
    options: ['Limit Order', 'Market Order', 'Stop-Loss Order', 'Post-Only Order'],
    correctIndex: 1,
    explanation: 'A Market Order prioritizes execution speed over price. It fills immediately against the best available resting limit orders in the order book.',
  },
  {
    id: 2,
    question: 'If a candlestick is GREEN on your trading chart, what does that signify?',
    options: [
      'The closing price was higher than the opening price (Price went up)',
      'The closing price was lower than the opening price (Price dropped)',
      'No orders were filled during that time interval',
      'The exchange experienced network maintenance',
    ],
    correctIndex: 0,
    explanation: 'A green candlestick indicates a bullish session: buyers pushed the price upward, so the closing price finished higher than the opening price.',
  },
  {
    id: 3,
    question: 'Should you ever share your crypto wallet Private Key or Secret Recovery Phrase?',
    options: [
      'Yes, if customer support requests it for identity verification',
      'Yes, with reputable trading bot services',
      'Never, under any circumstance — anyone with your private key has complete control of your funds',
      'Only if you need to reset your account password',
    ],
    correctIndex: 2,
    explanation: 'Never share your private key or recovery phrase. Legit exchanges and support agents will never ask for your private key. It grants total control over your funds.',
  },
  {
    id: 4,
    question: 'What causes slippage when executing a large Market Order?',
    options: [
      'The order size exceeds the liquidity at the top of the order book, sweeping into higher/lower price tiers',
      'A delay caused by slow internet connection',
      'Network transaction gas fees paid to the blockchain',
      'The exchange charging an extra hidden commission',
    ],
    correctIndex: 0,
    explanation: 'Slippage occurs when a market order is so large that it consumes all resting orders at the best price and begins filling at progressively worse prices deeper in the book.',
  },
  {
    id: 5,
    question: 'Why do exchanges offer lower (or zero) fees for "Maker" orders compared to "Taker" orders?',
    options: [
      'Maker orders require more server computing power',
      'Makers add resting liquidity to the order book, creating a healthier market for others',
      'Makers are exclusively institutional bank accounts',
      'Takers trade with higher leverage than makers',
    ],
    correctIndex: 1,
    explanation: 'Makers place resting limit orders that stay in the order book. By providing liquidity that other traders can match against, makers make the exchange liquid and attractive.',
  },
  {
    id: 6,
    question: 'What is the primary objective of placing a Stop-Loss order when opening a trade?',
    options: [
      'To guarantee maximum profit on every market spike',
      'To automatically close the trade at a predefined price, capping maximum loss and preserving capital',
      'To borrow additional margin from the exchange',
      'To convert spot tokens into interest-bearing staking yields',
    ],
    correctIndex: 1,
    explanation: 'A Stop-Loss order enforces disciplined risk management. It automatically executes an exit order when price falls to your risk threshold, preventing catastrophic portfolio drawdowns.',
  },
  {
    id: 7,
    question: 'In perpetual futures trading, what happens if your account margin falls below the Maintenance Margin threshold?',
    options: [
      'The exchange sends you an email warning and waits 7 business days',
      'The position is liquidated (automatically closed by the matching engine) to prevent account insolvency',
      'Your leverage is automatically increased to compensate',
      'The trading pair switches from perpetuals to spot mode',
    ],
    correctIndex: 1,
    explanation: 'If margin falls below the maintenance requirement, liquidation triggers to prevent the account from going into negative balance (debt).',
  },
  {
    id: 8,
    question: 'What is the purpose of the "Funding Rate" in Perpetual Futures contracts?',
    options: [
      'It is a fee kept entirely by the exchange as revenue',
      'It is a periodic payment exchanged between Longs and Shorts to tether perpetual contract prices to the spot index price',
      'It covers blockchain gas fees on withdrawals',
      'It pays interest on unborrowed stablecoins',
    ],
    correctIndex: 1,
    explanation: 'Because perpetuals have no expiry date, funding rates incentivize traders to hold the contract price close to spot index. When perps trade at a premium, longs pay shorts.',
  },
  {
    id: 9,
    question: 'What does a "Support Level" represent on a price chart?',
    options: [
      'A price ceiling where sellers consistently step in to take profit',
      'A price floor where buying demand is concentrated enough to pause or reverse a price decline',
      'The average exchange withdrawal fee',
      'The volume of trades executed within 24 hours',
    ],
    correctIndex: 1,
    explanation: 'Support is a price level where buyers historically step in with sufficient volume to overcome selling pressure, acting as an effective price floor.',
  },
  {
    id: 10,
    question: 'How does Cryptographic Proof of Reserves (PoR) verify that an exchange is solvent?',
    options: [
      'By showing an unverified screenshot of a bank statement',
      'By publishing verifiable Merkle tree liability roots on-chain that match total cryptographically proven wallet reserves',
      'By promising user insurance through an offshore holding entity',
      'By locking all withdrawals during volatility',
    ],
    correctIndex: 1,
    explanation: 'Proof of Reserves uses cryptographic Merkle tree commitments published on Ethereum (Sepolia) to prove that total exchange reserve assets equal or exceed all user liabilities.',
  },
];

export function LearnPage() {
  const [openStep, setOpenStep] = useState<number | null>(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [submittedQuiz, setSubmittedQuiz] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'FUNDAMENTALS' | 'ORDERS' | 'TECHNICAL' | 'RISK' | 'CRYPTO'>('ALL');

  const steps = [
    {
      title: 'Step 1: Fund Your Account',
      short: 'Deposit USDT or crypto to your wallet.',
      detail:
        'Navigate to your Wallet and deposit either testnet Sepolia assets or USDT. Your funds are secured by time-locked cold storage and verified on-chain via our daily Proof of Reserves.',
    },
    {
      title: 'Step 2: Choose Your Market Pair',
      short: 'Pick a high-liquidity pair like BTC/USDT or ETH/USDT.',
      detail:
        'Select the asset you want to trade from the top market selector. Spot trading allows you to buy and hold actual coins, while Futures (Perpetuals) enables leveraged trading on price action.',
    },
    {
      title: 'Step 3: Choose Order Type & Amount',
      short: 'Select Market or Limit and enter your desired quantity.',
      detail:
        'Use a Limit Order if you want exact price control, or a Market Order for instant fill. Set your desired quantity or use the quick percentage slider (25%, 50%, 75%, 100%).',
    },
    {
      title: 'Step 4: Execute & Monitor',
      short: 'Click Buy (Long) or Sell (Short) and track in Open Orders.',
      detail:
        'Our sub-millisecond matching engine executes matching orders instantly. Any resting orders appear in your Open Orders panel where you can cancel or amend them anytime.',
    },
  ];

  const handleSelectAnswer = (qId: number, optionIdx: number) => {
    if (submittedQuiz) return;
    setQuizAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
  };

  const calculateScore = () => {
    let score = 0;
    QUIZ_QUESTIONS.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) {
        score += 1;
      }
    });
    return score;
  };

  // 18 Comprehensive Learning Elements
  const learningElements = [
    {
      id: '01',
      title: 'How a Trade Works',
      category: 'FUNDAMENTALS',
      categoryName: 'Fundamentals',
      tag: 'Flowchart',
      desc: 'The lifecycle of capital: from deposit into an order, instant matching against counterparty liquidity, and wallet balance settlement.',
      diagram: (
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-2">
          <div className="flex items-center justify-between gap-1 text-[10px] font-mono font-semibold">
            <span className="px-2 py-1 rounded bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 flex-1 text-center">Deposit</span>
            <span className="text-[#26a69a]">➔</span>
            <span className="px-2 py-1 rounded bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 flex-1 text-center">Pair</span>
            <span className="text-[#26a69a]">➔</span>
            <span className="px-2 py-1 rounded bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 flex-1 text-center">Order</span>
          </div>
          <div className="flex justify-center text-[#26a69a] text-[10px] font-bold">↓</div>
          <div className="flex items-center justify-between gap-1 text-[10px] font-mono font-semibold">
            <span className="px-2 py-1 rounded bg-[#26a69a]/15 text-[#26a69a] border border-[#26a69a]/30 flex-1 text-center font-bold">✓ Filled</span>
            <span className="text-[#26a69a]">➔</span>
            <span className="px-2 py-1 rounded bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 flex-1 text-center">Custody Settle</span>
          </div>
        </div>
      ),
      stat: 'Matching Latency < 10ms',
    },
    {
      id: '02',
      title: 'Market Order vs. Limit Order',
      category: 'ORDERS',
      categoryName: 'Orders',
      tag: 'Execution',
      desc: 'Speed vs. Price Control. Market orders fill immediately at current best price; limit orders wait for your specific price target.',
      diagram: (
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center space-y-1">
            <Zap className="h-4 w-4 text-amber-500 mx-auto" />
            <div className="font-bold text-[11px] text-slate-900 dark:text-white">Market Order</div>
            <div className="text-[9px] text-slate-400">Immediate fill at best price</div>
            <span className="inline-block text-[8px] font-mono text-amber-500 font-bold bg-amber-500/10 px-1 rounded">Taker</span>
          </div>
          <div className="p-2.5 rounded-xl bg-[#26a69a]/10 border border-[#26a69a]/20 text-center space-y-1">
            <Target className="h-4 w-4 text-[#26a69a] mx-auto" />
            <div className="font-bold text-[11px] text-slate-900 dark:text-white">Limit Order</div>
            <div className="text-[9px] text-slate-400">Exact target or better</div>
            <span className="inline-block text-[8px] font-mono text-[#26a69a] font-bold bg-[#26a69a]/10 px-1 rounded">Maker</span>
          </div>
        </div>
      ),
      stat: 'Price Control vs Speed',
    },
    {
      id: '03',
      title: 'Anatomy of a Candlestick',
      category: 'TECHNICAL',
      categoryName: 'Technicals',
      tag: 'Charts',
      desc: 'Understand OHLC: Open, High, Low, and Close. Green signifies buyers won the period; red signals selling dominance.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] flex items-center justify-around">
          <div className="flex flex-col items-center">
            <div className="w-0.5 h-3 bg-slate-400" />
            <div className="w-8 h-12 rounded-sm bg-[#26a69a] flex items-center justify-center text-[9px] font-mono font-bold text-white shadow-xs">
              +$500
            </div>
            <div className="w-0.5 h-3 bg-slate-400" />
            <span className="text-[9px] font-mono text-[#26a69a] font-bold mt-1">Bullish</span>
          </div>
          <div className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 space-y-1">
            <div>↑ High Wick</div>
            <div className="text-slate-900 dark:text-white font-bold">█ Real Body</div>
            <div>↓ Low Wick</div>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-0.5 h-3 bg-slate-400" />
            <div className="w-8 h-12 rounded-sm bg-[#ef5350] flex items-center justify-center text-[9px] font-mono font-bold text-white shadow-xs">
              -$500
            </div>
            <div className="w-0.5 h-3 bg-slate-400" />
            <span className="text-[9px] font-mono text-[#ef5350] font-bold mt-1">Bearish</span>
          </div>
        </div>
      ),
      stat: 'OHLC Time Interval',
    },
    {
      id: '04',
      title: 'Risk Management & Stop Loss',
      category: 'RISK',
      categoryName: 'Risk',
      tag: 'Capital Safety',
      desc: 'Protect capital first. Setting an automated stop-loss floor order prevents catastrophic losses when volatility strikes.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] relative h-24 flex flex-col justify-between overflow-hidden">
          <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 200 80">
            <path d="M 10 15 Q 50 10, 90 35 T 150 55 T 190 70" fill="none" stroke="#ef5350" strokeWidth="2" />
            <line x1="0" y1="55" x2="200" y2="55" stroke="#ef5350" strokeWidth="1.5" strokeDasharray="4 3" />
          </svg>
          <div className="relative z-10 flex justify-between text-[9px] font-mono">
            <span className="text-slate-700 dark:text-zinc-300 font-bold">Entry: $76,000</span>
            <span className="text-slate-400">Downtrend</span>
          </div>
          <div className="relative z-10 text-[9px] font-mono text-[#ef5350] font-bold bg-[#ef5350]/10 px-1.5 py-0.5 rounded w-fit">
            Stop Loss Trigger @ $73,500 (-3.2%)
          </div>
        </div>
      ),
      stat: 'Capital Preservation',
    },
    {
      id: '05',
      title: 'The Order Book (Supply & Demand)',
      category: 'ORDERS',
      categoryName: 'Orders',
      tag: 'Depth',
      desc: 'Real-time queue of bids and asks. Buyers (green) compete at the bottom, while sellers (red) queue above the spread.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-1 font-mono text-[10px]">
          <div className="flex justify-between text-[#ef5350] font-bold">
            <span>74,424.00 (Ask)</span>
            <span>1.42 BTC</span>
          </div>
          <div className="py-1 px-2 rounded bg-slate-200/50 dark:bg-white/5 flex justify-between text-[9px] text-slate-500">
            <span>Spread: $1.00</span>
            <span>Mid: $74,423.50</span>
          </div>
          <div className="flex justify-between text-[#26a69a] font-bold">
            <span>74,423.00 (Bid)</span>
            <span>2.18 BTC</span>
          </div>
        </div>
      ),
      stat: 'Live Liquidity Depth',
    },
    {
      id: '06',
      title: 'What is a Crypto Wallet?',
      category: 'CRYPTO',
      categoryName: 'Crypto & Custody',
      tag: 'Keys',
      desc: 'Your Public Key is your account number for receiving funds. Your Private Key is the secret cryptographic password that signs transactions.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-2 font-mono text-[10px]">
          <div className="flex items-center gap-2 text-slate-700 dark:text-zinc-300">
            <Wallet className="h-3.5 w-3.5 text-[#26a69a] shrink-0" />
            <div className="truncate">Public Key: 0x71C...49b (Share freely)</div>
          </div>
          <div className="flex items-center gap-2 text-[#ef5350]">
            <Key className="h-3.5 w-3.5 text-[#ef5350] shrink-0" />
            <div className="font-bold">Private Key: Keep 100% Secret!</div>
          </div>
        </div>
      ),
      stat: 'Self-Sovereignty',
    },
    {
      id: '07',
      title: 'Slippage & Price Impact',
      category: 'ORDERS',
      categoryName: 'Orders',
      tag: 'Liquidity',
      desc: 'When large market orders exceed top-of-book liquidity, they sweep higher/lower price tiers, resulting in an average fill worse than expected.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-1.5 font-mono text-[10px]">
          <div className="flex justify-between text-slate-400 text-[9px]">
            <span>Order Size: 10 BTC</span>
            <span className="text-[#ef5350]">Slippage: 0.42%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden flex">
            <div className="bg-[#26a69a] w-1/3" title="Best Price Tier" />
            <div className="bg-amber-500 w-1/3" title="Tier 2" />
            <div className="bg-[#ef5350] w-1/3" title="Tier 3 (Worst)" />
          </div>
          <div className="flex justify-between text-[9px] text-slate-500">
            <span>$74,420</span>
            <span>$74,510</span>
            <span>$74,730</span>
          </div>
        </div>
      ),
      stat: 'Order Book Depth Impact',
    },
    {
      id: '08',
      title: 'Maker vs. Taker Fees',
      category: 'FUNDAMENTALS',
      categoryName: 'Fundamentals',
      tag: 'Fee Structure',
      desc: 'Makers post liquidity into the book and receive zero or discounted fees. Takers match instantly against existing orders and pay standard taker fees.',
      diagram: (
        <div className="grid grid-cols-2 gap-2 text-center font-mono text-[10px]">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-1">
            <div className="font-bold text-emerald-500">Maker (Add)</div>
            <div className="text-base font-black text-slate-900 dark:text-white">0.00%</div>
            <div className="text-[9px] text-slate-400">Resting limit order</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-1">
            <div className="font-bold text-slate-700 dark:text-zinc-300">Taker (Take)</div>
            <div className="text-base font-black text-slate-900 dark:text-white">0.05%</div>
            <div className="text-[9px] text-slate-400">Instant market order</div>
          </div>
        </div>
      ),
      stat: 'Exchange Incentive Model',
    },
    {
      id: '09',
      title: 'Support & Resistance Levels',
      category: 'TECHNICAL',
      categoryName: 'Technicals',
      tag: 'Price Action',
      desc: 'Support is a price floor where buyers step in with strong demand. Resistance is a ceiling where sellers take profit and cap price advances.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-2 font-mono text-[10px]">
          <div className="border-b-2 border-dashed border-[#ef5350] pb-1 flex justify-between text-[#ef5350] font-bold">
            <span>Resistance Ceiling</span>
            <span>$76,500</span>
          </div>
          <div className="text-center text-slate-400 py-1 text-[9px]">
            ↕ Price Fluctuates in Range
          </div>
          <div className="border-t-2 border-dashed border-[#26a69a] pt-1 flex justify-between text-[#26a69a] font-bold">
            <span>Support Floor</span>
            <span>$73,200</span>
          </div>
        </div>
      ),
      stat: 'Key Reaction Zones',
    },
    {
      id: '10',
      title: 'Leverage & Margin Multiplier',
      category: 'ORDERS',
      categoryName: 'Orders',
      tag: 'Perpetuals',
      desc: 'Leverage amplifies your purchasing power. With 10x leverage, 1,000 USDT collateral allows you to open a 10,000 USDT position size.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-2 font-mono text-[10px]">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Collateral (Margin)</span>
            <span className="font-bold text-slate-900 dark:text-white">$1,000 USDT</span>
          </div>
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#26a69a]" />
            <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div className="bg-[#26a69a] h-full w-[20%]" />
            </div>
            <span className="font-bold text-[#26a69a]">10x</span>
          </div>
          <div className="flex items-center justify-between text-emerald-500 font-bold">
            <span>Total Position Power</span>
            <span>$10,000 USDT</span>
          </div>
        </div>
      ),
      stat: 'Borrowed Exposure Risk',
    },
    {
      id: '11',
      title: 'Liquidation & Maintenance Margin',
      category: 'RISK',
      categoryName: 'Risk',
      tag: 'Perpetuals',
      desc: 'If an adverse price move shrinks your remaining margin below the required maintenance percentage, the position is automatically closed.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-2 font-mono text-[10px]">
          <div className="flex justify-between">
            <span className="text-slate-400">Position Entry</span>
            <span className="font-bold text-slate-900 dark:text-white">$74,000 (Long 20x)</span>
          </div>
          <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-[#ef5350] flex justify-between font-bold">
            <span>Liquidation Price</span>
            <span>$70,670 (-4.5%)</span>
          </div>
          <div className="text-[9px] text-slate-400">
            Tip: Always set stop-losses above your liquidation price.
          </div>
        </div>
      ),
      stat: 'Forced Position Closure',
    },
    {
      id: '12',
      title: 'Perpetual Funding Rates',
      category: 'FUNDAMENTALS',
      categoryName: 'Fundamentals',
      tag: 'Derivatives',
      desc: 'Periodic cash transfers between longs and shorts every 8 hours. When perps trade above spot, longs pay shorts to anchor the contract price.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-1.5 font-mono text-[10px]">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Current Funding Rate</span>
            <span className="font-bold text-[#26a69a]">+0.0100% / 8h</span>
          </div>
          <div className="flex items-center justify-between text-[9px] text-slate-600 dark:text-zinc-400 pt-1">
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-bold">Longs Pay</span>
            <span>➔ ➔ ➔</span>
            <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-500 font-bold">Shorts Receive</span>
          </div>
          <div className="text-[8px] text-slate-400 text-center pt-0.5">Pegged to Spot Index Price</div>
        </div>
      ),
      stat: 'Spot Price Pegging',
    },
    {
      id: '13',
      title: 'Take-Profit (TP) & Trailing Stop',
      category: 'RISK',
      categoryName: 'Risk',
      tag: 'Execution',
      desc: 'Lock in gains methodically. A Take-Profit order automatically closes portions of your position at designated profit milestones.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-1.5 font-mono text-[10px]">
          <div className="flex justify-between text-emerald-500 font-bold">
            <span>TP 2: $78,000 (+5.4%)</span>
            <span>Close 50%</span>
          </div>
          <div className="flex justify-between text-[#26a69a] font-bold">
            <span>TP 1: $76,000 (+2.7%)</span>
            <span>Close 50%</span>
          </div>
          <div className="flex justify-between text-slate-400 border-t border-slate-200 dark:border-white/10 pt-1">
            <span>Entry: $74,000</span>
            <span>Stop: $72,800</span>
          </div>
        </div>
      ),
      stat: 'Systematic Profit Taking',
    },
    {
      id: '14',
      title: 'Proof of Reserves (PoR) & Merkle Trees',
      category: 'CRYPTO',
      categoryName: 'Crypto & Custody',
      tag: 'Solvency',
      desc: 'Exchanges aggregate all user account balances into a cryptographic Merkle Tree. The root hash is recorded on Ethereum Sepolia for mathematical proof of 100%+ backing.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-1.5 font-mono text-[10px]">
          <div className="p-1.5 rounded bg-[#26a69a]/10 border border-[#26a69a]/30 text-center font-bold text-[#26a69a] text-[9px]">
            Merkle Root Hash on Sepolia: 0x7c94...0129
          </div>
          <div className="flex justify-around text-[8px] text-slate-400">
            <span>Branch Hash L</span>
            <span>Branch Hash R</span>
          </div>
          <div className="flex justify-between text-[8px] text-slate-500">
            <span>User 1 ($50k)</span>
            <span>User 2 ($25k)</span>
            <span>User 3 ($30k)</span>
          </div>
        </div>
      ),
      stat: 'On-Chain Mathematical Audit',
    },
    {
      id: '15',
      title: 'Cold Storage vs. Hot Wallets',
      category: 'CRYPTO',
      categoryName: 'Crypto & Custody',
      tag: 'Security',
      desc: 'Over 85% of funds are kept in offline, time-locked multi-signature cold vaults. Only a small working balance is kept in online hot wallets for instant withdrawals.',
      diagram: (
        <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
          <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-center space-y-1">
            <Lock className="h-4 w-4 text-blue-500 mx-auto" />
            <div className="font-bold text-slate-900 dark:text-white">Cold Vault (85%+)</div>
            <div className="text-[8px] text-slate-400">Multi-Sig offline hardware</div>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center space-y-1">
            <Coins className="h-4 w-4 text-amber-500 mx-auto" />
            <div className="font-bold text-slate-900 dark:text-white">Hot Wallet (15%)</div>
            <div className="text-[8px] text-slate-400">Instant withdrawal queue</div>
          </div>
        </div>
      ),
      stat: 'Multi-Sig Key Isolation',
    },
    {
      id: '16',
      title: 'Trading Volume & Trend Confirmation',
      category: 'TECHNICAL',
      categoryName: 'Technicals',
      tag: 'Indicators',
      desc: 'High trading volume confirms price breakout validity. Price increases on declining volume suggest buyer exhaustion and high probability of reversal.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-2 font-mono text-[10px]">
          <div className="flex items-end justify-between h-14 gap-1 px-2">
            <div className="w-4 bg-[#26a69a] h-[30%] rounded-t" />
            <div className="w-4 bg-[#26a69a] h-[55%] rounded-t" />
            <div className="w-4 bg-[#26a69a] h-[95%] rounded-t" />
            <div className="w-4 bg-[#ef5350] h-[40%] rounded-t" />
            <div className="w-4 bg-[#26a69a] h-[80%] rounded-t" />
          </div>
          <div className="flex justify-between text-[9px] text-slate-400">
            <span>Low (Caution)</span>
            <span className="text-[#26a69a] font-bold">Surge = Trend Real</span>
          </div>
        </div>
      ),
      stat: 'Conviction Metric',
    },
    {
      id: '17',
      title: 'Dollar-Cost Averaging (DCA)',
      category: 'FUNDAMENTALS',
      categoryName: 'Fundamentals',
      tag: 'Strategy',
      desc: 'Investing a fixed dollar amount at regular intervals (e.g. $100 every Monday) eliminates the emotional stress of attempting to perfectly time market bottoms.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-1.5 font-mono text-[10px]">
          <div className="flex justify-between text-slate-700 dark:text-zinc-300">
            <span>Month 1: $100 @ $80k</span>
            <span className="text-slate-400">0.00125 BTC</span>
          </div>
          <div className="flex justify-between text-slate-700 dark:text-zinc-300">
            <span>Month 2: $100 @ $60k</span>
            <span className="text-[#26a69a]">0.00166 BTC (Dip)</span>
          </div>
          <div className="pt-1 border-t border-slate-200 dark:border-white/10 flex justify-between font-bold text-[#26a69a]">
            <span>Average Entry</span>
            <span>$68,500 Avg Price</span>
          </div>
        </div>
      ),
      stat: 'Stress-Free Accumulation',
    },
    {
      id: '18',
      title: 'Risk-to-Reward Ratio (R:R)',
      category: 'RISK',
      categoryName: 'Risk',
      tag: 'Strategy',
      desc: 'Only enter trades where potential reward significantly outweighs risk (e.g. 1:3). With a 1:3 R:R, even a 40% win rate produces consistent long-term profitability.',
      diagram: (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b0e11] border border-slate-200 dark:border-[#2b3139] space-y-1.5 font-mono text-[10px]">
          <div className="p-2 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex justify-between font-bold">
            <span>Target Profit (3R)</span>
            <span>+$900 (+9%)</span>
          </div>
          <div className="p-1 rounded bg-slate-200 dark:bg-white/5 text-center text-slate-400 text-[9px]">
            Entry Level: $74,000
          </div>
          <div className="p-1.5 rounded bg-red-500/15 border border-red-500/30 text-[#ef5350] flex justify-between font-bold">
            <span>Stop Loss (1R)</span>
            <span>-$300 (-3%)</span>
          </div>
        </div>
      ),
      stat: 'Asymmetric Math Advantage',
    },
  ];

  const filteredElements = learningElements.filter((item) => {
    if (categoryFilter === 'ALL') return true;
    return item.category === categoryFilter;
  });

  return (
    <div className="min-h-screen bg-[#f8f9fa] dark:bg-[#0b0e11] text-slate-900 dark:text-zinc-100 font-sans transition-colors duration-200">
      <Navbar />

      {/* ============================================================ */}
      {/* 1. HERO SECTION                                              */}
      {/* ============================================================ */}
      <section className="relative border-b border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#111418] px-6 lg:px-12 py-12 lg:py-16 transition-colors">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl space-y-3">
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.1]">
              Master the Markets.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-400 leading-relaxed">
              New to crypto? Skip the jargon. Learn the fundamentals of trading with 18 visual, interactive guides and test your knowledge with the mastery quiz.
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. CORE CONCEPTS GRID (18 Visual Modules)                    */}
      {/* ============================================================ */}
      <section className="max-w-6xl mx-auto px-6 lg:px-12 py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Trading Fundamentals & Mechanics
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
              Visual models for order books, technical price action, perpetuals, and risk management.
            </p>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs font-semibold">
            {[
              { id: 'ALL', label: 'All (18)' },
              { id: 'FUNDAMENTALS', label: 'Fundamentals' },
              { id: 'ORDERS', label: 'Orders & Depth' },
              { id: 'TECHNICAL', label: 'Technicals' },
              { id: 'RISK', label: 'Risk' },
              { id: 'CRYPTO', label: 'Crypto & PoR' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer text-xs ${
                  categoryFilter === tab.id
                    ? 'bg-white dark:bg-[#161a1e] text-slate-900 dark:text-white shadow-xs font-bold'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredElements.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl p-6 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] shadow-sm hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-end mb-4">
                  <span className="text-xs text-slate-400 dark:text-zinc-500 font-mono">{item.id}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed mb-4">
                  {item.desc}
                </p>

                {/* Diagram slot */}
                <div className="mb-2">
                  {item.diagram}
                </div>
              </div>

              <div className="pt-4 mt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                <span>{item.categoryName}</span>
                <span className="font-mono font-bold text-[#26a69a]">{item.stat}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3. STEP-BY-STEP ACCORDION                                    */}
      {/* ============================================================ */}
      <section className="border-t border-slate-200 dark:border-[#2b3139] bg-white dark:bg-[#111418] py-14 px-6 lg:px-12 transition-colors">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-mono font-bold text-[#26a69a] uppercase tracking-wider">
              Execution Guide
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Your First Trade in 4 Steps
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
              A frictionless walkthrough from account setup to order execution.
            </p>
          </div>

          <div className="space-y-3">
            {steps.map((step, idx) => {
              const isOpen = openStep === idx;
              return (
                <div
                  key={step.title}
                  className="rounded-2xl border border-slate-200 dark:border-[#2b3139] bg-slate-50/50 dark:bg-[#161a1e] overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setOpenStep(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span className="h-7 w-7 rounded-full bg-[#26a69a]/10 text-[#26a69a] flex items-center justify-center font-mono font-bold text-xs shrink-0">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-bold text-sm text-slate-900 dark:text-white">
                          {step.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-zinc-400">
                          {step.short}
                        </div>
                      </div>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="px-5 pb-5 pt-1 text-xs text-slate-600 dark:text-zinc-300 leading-relaxed border-t border-slate-200/50 dark:border-white/5 font-sans">
                          {step.detail}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 4. EXPANDED INTERACTIVE MINI-QUIZ (10 Questions)             */}
      {/* ============================================================ */}
      <section className="max-w-4xl mx-auto px-6 lg:px-12 py-16">
        <div className="rounded-3xl p-6 sm:p-10 bg-white dark:bg-[#161a1e] border border-slate-200 dark:border-[#2b3139] shadow-md space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-white/5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#26a69a] uppercase tracking-wider mb-1">
                <span>Knowledge Check</span>
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                Test Your Trading Knowledge
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Answer these 10 scenario questions to reinforce the core concepts you've learned.
              </p>
            </div>

            {submittedQuiz && (
              <div className="px-4 py-2 rounded-2xl bg-[#26a69a]/10 border border-[#26a69a]/30 text-[#26a69a] text-center font-mono shrink-0">
                <div className="text-xs font-semibold">Your Score</div>
                <div className="text-xl font-black">
                  {calculateScore()} / {QUIZ_QUESTIONS.length}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-8">
            {QUIZ_QUESTIONS.map((q, qIndex) => {
              const selectedIdx = quizAnswers[q.id];

              return (
                <div key={q.id} className="space-y-3 pb-6 border-b border-slate-100 dark:border-white/5 last:border-0 last:pb-0">
                  <div className="font-bold text-sm text-slate-900 dark:text-white flex items-start gap-2.5">
                    <span className="font-mono text-xs text-[#26a69a] bg-[#26a69a]/10 px-2 py-0.5 rounded">
                      Q{qIndex + 1}
                    </span>
                    <span>{q.question}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {q.options.map((option, optIdx) => {
                      const isChosen = selectedIdx === optIdx;
                      const isCorrect = q.correctIndex === optIdx;

                      let btnStyle =
                        'border-slate-200 dark:border-[#2b3139] bg-slate-50/50 dark:bg-[#0b0e11] text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-zinc-600';

                      if (isChosen && !submittedQuiz) {
                        btnStyle =
                          'border-[#26a69a] bg-[#26a69a]/10 text-[#26a69a] font-semibold';
                      }

                      if (submittedQuiz) {
                        if (isCorrect) {
                          btnStyle =
                            'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold';
                        } else if (isChosen && !isCorrect) {
                          btnStyle =
                            'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400 font-semibold';
                        }
                      }

                      return (
                        <button
                          key={option}
                          type="button"
                          disabled={submittedQuiz}
                          onClick={() => handleSelectAnswer(q.id, optIdx)}
                          className={`p-3 rounded-xl border text-xs text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${btnStyle}`}
                        >
                          <span>{option}</span>
                          {submittedQuiz && isCorrect && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                          )}
                          {submittedQuiz && isChosen && !isCorrect && (
                            <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {submittedQuiz && (
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                      <strong className="text-slate-900 dark:text-white">Explanation: </strong>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-xs text-slate-500 dark:text-zinc-400 font-mono">
              {Object.keys(quizAnswers).length} of {QUIZ_QUESTIONS.length} questions answered
            </span>

            {!submittedQuiz ? (
              <button
                type="button"
                onClick={() => setSubmittedQuiz(true)}
                disabled={Object.keys(quizAnswers).length === 0}
                className="px-6 py-2.5 rounded-xl bg-[#26a69a] hover:bg-[#208b81] disabled:opacity-50 text-white font-bold text-xs transition-colors shadow-sm cursor-pointer"
              >
                Submit Answers
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSubmittedQuiz(false);
                  setQuizAnswers({});
                }}
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-xs transition-colors cursor-pointer"
              >
                Retake Quiz
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 5. CALL TO ACTION BANNER                                     */}
      {/* ============================================================ */}
      <section className="max-w-6xl mx-auto px-6 lg:px-12 pb-20">
        <div className="relative rounded-3xl overflow-hidden bg-slate-900 dark:bg-[#161a1e] border border-slate-800 dark:border-[#2b3139] p-8 sm:p-12 text-center text-white space-y-6 shadow-2xl">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight max-w-2xl mx-auto">
            Ready to put theory into practice?
          </h2>

          <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Jump directly into the Obsidian trading dashboard with testnet trading environment and 100,000 USDT demo balance included. Practice placing limit and market orders in real time with live market data feeds.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to="/trade/BTC_USDT"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[#26a69a] hover:bg-[#208b81] text-white font-bold text-sm transition-all shadow-lg hover:shadow-[#26a69a]/25 active:scale-[0.98] cursor-pointer"
            >
              Open Trading Terminal <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              to="/markets"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition-colors border border-white/10"
            >
              Explore Live Markets
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
