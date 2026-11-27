import { useEffect, useRef } from 'react';
import {
  createChart,
  ColorType,
  CandlestickSeries,
  HistogramSeries,
  type UTCTimestamp,
} from 'lightweight-charts';
import { useThemeStore } from '@/store/useThemeStore';
import { fetchLiveKlines } from '@/api/liveMarkets';

export function HeroChartPreview() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const UP_COLOR = '#26a69a';
  const DOWN_COLOR = '#ef5350';
  const UP_VOL_COLOR = 'rgba(38, 166, 154, 0.4)';
  const DOWN_VOL_COLOR = 'rgba(239, 83, 80, 0.4)';

  useEffect(() => {
    if (!containerRef.current) return;

    const chartBg = isDark ? '#0b0e11' : '#f8fafc';
    const textColor = isDark ? '#71717a' : '#94a3b8';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.04)';

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: chartBg },
        textColor: textColor,
      },
      grid: {
        vertLines: { color: gridColor },
        horzLines: { color: gridColor },
      },
      timeScale: {
        visible: true,
        borderColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
      },
      rightPriceScale: {
        visible: true,
        borderColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
      },
      crosshair: {
        vertLine: { visible: false },
        horzLine: { visible: false },
      },
      handleScroll: false,
      handleScale: false,
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: UP_COLOR,
      downColor: DOWN_COLOR,
      borderVisible: false,
      wickUpColor: UP_COLOR,
      wickDownColor: DOWN_COLOR,
    });

    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: 'rgba(255, 255, 255, 0.15)',
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });

    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.82,
        bottom: 0,
      },
    });

    let isCancelled = false;

    fetchLiveKlines('BTC_USDT', '1h', 50)
      .then((klines) => {
        if (isCancelled) return;

        if (klines && klines.length > 0) {
          const candles = klines.map((k) => ({
            time: k.time as UTCTimestamp,
            open: k.open,
            high: k.high,
            low: k.low,
            close: k.close,
          }));

          const vol = klines.map((k) => ({
            time: k.time as UTCTimestamp,
            value: k.volume,
            color: k.close >= k.open ? UP_VOL_COLOR : DOWN_VOL_COLOR,
          }));

          candleSeries.setData(candles);
          volumeSeries.setData(vol);
          chart.timeScale().fitContent();
        }
      })
      .catch((err) => {
        console.warn('Hero preview klines fallback:', err);
      });

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    observer.observe(containerRef.current);

    return () => {
      isCancelled = true;
      observer.disconnect();
      chart.remove();
    };
  }, [isDark]);

  return <div ref={containerRef} className="w-full h-full relative" />;
}
