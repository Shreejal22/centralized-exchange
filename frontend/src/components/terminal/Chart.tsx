import { useEffect, useRef, useState } from 'react';
import {
  createChart,
  ColorType,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  LineStyle,
  type UTCTimestamp,
} from 'lightweight-charts';
import { useThemeStore } from '@/store/useThemeStore';
import { fetchLiveKlines } from '@/api/liveMarkets';

interface ChartProps {
  currentPairId: string;
  orderPreview?: { price: number; side: 'BUY' | 'SELL' } | null;
}

function calculateSMA(data: { time: any; close: number }[], period: number) {
  const result = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) continue;
    let sum = 0;
    for (let j = 0; j < period; j++) {
      sum += data[i - j].close;
    }
    result.push({ time: data[i].time, value: sum / period });
  }
  return result;
}

function calculateEMA(data: { time: any; close: number }[], period: number) {
  const result = [];
  const k = 2 / (period + 1);
  let prevEma: number | null = null;
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) continue;
    if (prevEma === null) {
      let sum = 0;
      for (let j = 0; j < period; j++) {
        sum += data[i - j].close;
      }
      prevEma = sum / period;
    } else {
      prevEma = data[i].close * k + prevEma * (1 - k);
    }
    result.push({ time: data[i].time, value: prevEma });
  }
  return result;
}

export function Chart({ currentPairId, orderPreview }: ChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const candleSeriesRef = useRef<any>(null);
  const volumeSeriesRef = useRef<any>(null);
  const maSeriesRef = useRef<any>(null);
  const emaSeriesRef = useRef<any>(null);

  const [timeframe, setTimeframe] = useState('1h');
  const [showMA, setShowMA] = useState(true);
  const [showEMA, setShowEMA] = useState(true);
  const [loading, setLoading] = useState(true);
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  // Obsidian softer color palette
  const UP_COLOR = '#26a69a'; // Soft muted teal/green
  const DOWN_COLOR = '#ef5350'; // Soft muted coral/pinkish red
  const UP_VOL_COLOR = 'rgba(38, 166, 154, 0.4)';
  const DOWN_VOL_COLOR = 'rgba(239, 83, 80, 0.4)';

  // 1. Setup Chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const textColor = isDark ? '#848e9c' : '#64748b';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.05)';
    const borderColor = isDark ? '#2b3139' : '#e2e8f0';

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: textColor,
      },
      grid: {
        vertLines: { color: gridColor },
        horzLines: { color: gridColor },
      },
      crosshair: {
        mode: 1,
        vertLine: {
          color: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)',
          width: 1,
          style: 3,
        },
        horzLine: {
          color: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)',
          width: 1,
          style: 3,
        },
      },
      timeScale: {
        borderColor: borderColor,
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: borderColor,
      },
    });

    chartRef.current = chart;

    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: UP_COLOR,
      downColor: DOWN_COLOR,
      borderVisible: false,
      wickUpColor: UP_COLOR,
      wickDownColor: DOWN_COLOR,
    });
    candleSeriesRef.current = candlestickSeries;

    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: 'rgba(255, 255, 255, 0.15)',
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volumeSeriesRef.current = volumeSeries;

    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.8,
        bottom: 0,
      },
    });

    const maSeries = chart.addSeries(LineSeries, {
      color: '#38bdf8',
      lineWidth: 1,
      title: 'MA 20',
    });
    maSeriesRef.current = maSeries;

    const emaSeries = chart.addSeries(LineSeries, {
      color: '#fbbf24',
      lineWidth: 1,
      title: 'EMA 50',
    });
    emaSeriesRef.current = emaSeries;

    // Load Real Live Klines from API
    let isCancelled = false;
    setLoading(true);

    fetchLiveKlines(currentPairId, timeframe, 150)
      .then((klines) => {
        if (isCancelled) return;

        let formattedCandles: any[] = [];
        let formattedVolume: any[] = [];

        if (klines && klines.length > 0) {
          formattedCandles = klines.map((k) => ({
            time: k.time as UTCTimestamp,
            open: k.open,
            high: k.high,
            low: k.low,
            close: k.close,
          }));

          formattedVolume = klines.map((k) => ({
            time: k.time as UTCTimestamp,
            value: k.volume,
            color: k.close >= k.open ? UP_VOL_COLOR : DOWN_VOL_COLOR,
          }));
        } else {
          // Fallback baseline in case network error
          let time = Math.floor(Date.now() / 1000) - 150 * 3600;
          let basePrice = 74400;
          for (let i = 0; i < 150; i++) {
            const open = basePrice + Math.random() * 200 - 100;
            const close = basePrice + Math.random() * 200 - 100;
            const high = Math.max(open, close) + Math.random() * 80;
            const low = Math.min(open, close) - Math.random() * 80;
            formattedCandles.push({ time: time as UTCTimestamp, open, high, low, close });
            formattedVolume.push({
              time: time as UTCTimestamp,
              value: Math.random() * 500,
              color: close >= open ? UP_VOL_COLOR : DOWN_VOL_COLOR,
            });
            basePrice = close;
            time += 3600;
          }
        }

        candlestickSeries.setData(formattedCandles);
        volumeSeries.setData(formattedVolume);

        const maData = calculateSMA(formattedCandles, 20);
        const emaData = calculateEMA(formattedCandles, 50);
        maSeries.setData(showMA ? maData : []);
        emaSeries.setData(showEMA ? emaData : []);

        chart.timeScale().fitContent();
        setLoading(false);
      })
      .catch((err) => {
        console.warn('Failed to load live klines:', err);
        setLoading(false);
      });

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
        });
      }
    };

    handleResize();

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(chartContainerRef.current);

    return () => {
      isCancelled = true;
      resizeObserver.disconnect();
      chart.remove();
    };
  }, [timeframe, currentPairId, showMA, showEMA]);

  // Dynamically update colors on theme change so canvas syncs with CSS transition
  useEffect(() => {
    if (!chartRef.current) return;
    const textColor = isDark ? '#848e9c' : '#64748b';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.05)';
    const borderColor = isDark ? '#2b3139' : '#e2e8f0';

    chartRef.current.applyOptions({
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: textColor,
      },
      grid: {
        vertLines: { color: gridColor },
        horzLines: { color: gridColor },
      },
      crosshair: {
        vertLine: {
          color: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)',
        },
        horzLine: {
          color: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)',
        },
      },
      timeScale: {
        borderColor: borderColor,
      },
      rightPriceScale: {
        borderColor: borderColor,
      },
    });
  }, [isDark]);

  // 2. Draw the BUY/SELL order line with matching softer colors
  useEffect(() => {
    const series = candleSeriesRef.current;
    if (!series) return;

    let line: any = null;

    if (orderPreview) {
      line = series.createPriceLine({
        price: orderPreview.price,
        color: orderPreview.side === 'BUY' ? UP_COLOR : DOWN_COLOR,
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: orderPreview.side,
      });
    }

    return () => {
      if (line && series) {
        series.removePriceLine(line);
      }
    };
  }, [orderPreview]);

  return (
    <div className="flex flex-col h-full w-full bg-white dark:bg-[#161a1e] text-slate-800 dark:text-zinc-100 transition-colors">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 dark:border-[#2b3139] bg-slate-50/60 dark:bg-[#161a1e] shrink-0">
        <div className="flex items-center gap-1.5">
          {['1m', '5m', '15m', '1h', '4h', '1d'].map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${
                timeframe === tf
                  ? 'bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white font-semibold'
                  : 'text-slate-500 dark:text-[#848e9c] hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.04]'
              }`}
            >
              {tf}
            </button>
          ))}
          {loading && (
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono ml-2 animate-pulse">
              Loading live bars…
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs font-mono font-medium">
          <button
            type="button"
            onClick={() => setShowMA(!showMA)}
            className={`px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
              showMA
                ? 'bg-[#38bdf8]/15 text-[#38bdf8] border-[#38bdf8]/30 font-semibold'
                : 'text-slate-400 dark:text-zinc-500 border-slate-200 dark:border-white/5 hover:text-slate-600 dark:hover:text-zinc-300'
            }`}
          >
            MA 20
          </button>
          <button
            type="button"
            onClick={() => setShowEMA(!showEMA)}
            className={`px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
              showEMA
                ? 'bg-[#fbbf24]/15 text-[#fbbf24] border-[#fbbf24]/30 font-semibold'
                : 'text-slate-400 dark:text-zinc-500 border-slate-200 dark:border-white/5 hover:text-slate-600 dark:hover:text-zinc-300'
            }`}
          >
            EMA 50
          </button>
        </div>
      </div>

      <div className="flex-1 w-full relative" ref={chartContainerRef} />
    </div>
  );
}