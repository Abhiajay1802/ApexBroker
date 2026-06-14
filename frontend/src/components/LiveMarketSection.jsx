import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { useStockStore } from '../store/useStockStore';
import { formatINR } from '../utils/currency';

const LIVE_SYMBOLS = ['GOOG', 'TSLA', 'AMZN', 'META', 'NVDA'];

const useCountUp = (value, duration = 260) => {
  const [displayValue, setDisplayValue] = useState(Number(value) || 0);
  const previousRef = useRef(Number(value) || 0);

  useEffect(() => {
    const next = Number(value) || 0;
    const previous = previousRef.current;
    if (previous === next) return;

    const startedAt = performance.now();
    let frameId;

    const step = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(previous + (next - previous) * eased);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        previousRef.current = next;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration]);

  return displayValue;
};

const LiveMarketRow = ({ stock }) => {
  const previousPriceRef = useRef(stock?.price || 0);
  const [flash, setFlash] = useState(null);
  const animatedPrice = useCountUp(stock?.price || 0);
  const isPositive = (stock?.changePercent || 0) >= 0;

  useEffect(() => {
    if (!stock?.price) return;
    const previousPrice = previousPriceRef.current;
    if (stock.price > previousPrice) setFlash('up');
    if (stock.price < previousPrice) setFlash('down');
    previousPriceRef.current = stock.price;

    const timeout = setTimeout(() => setFlash(null), 420);
    return () => clearTimeout(timeout);
  }, [stock?.price]);

  if (!stock) return null;

  return (
    <motion.button
      type="button"
      onClick={() => {
        useStockStore.getState().setSelectedSymbol(stock.symbol);
        window.navigateTo(`/stock/${stock.symbol}`);
      }}
      whileHover={{ y: -1 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className={`market-row w-full grid grid-cols-[44px_1fr_58px] items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
        flash === 'up' ? 'price-flash-up' : flash === 'down' ? 'price-flash-down' : 'hover:bg-slate-800/45'
      }`}
    >
      <span className="text-xs font-extrabold tracking-wide text-white font-mono">{stock.symbol}</span>
      <span className="text-right text-[11px] font-bold text-slate-200 font-mono tabular-nums">
        {formatINR(animatedPrice, { maximumFractionDigits: 2 })}
      </span>
      <span className={`inline-flex items-center justify-end gap-0.5 text-[11px] font-bold font-mono tabular-nums ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
        {isPositive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
        {Math.abs(stock.changePercent || 0).toFixed(2)}%
      </span>
    </motion.button>
  );
};

const LiveMarketSection = () => {
  const stocks = useStockStore((state) => state.stocks);
  const fetchStocks = useStockStore((state) => state.fetchStocks);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchStocks(false);
    }, 15000);

    return () => clearInterval(interval);
  }, [fetchStocks]);

  const liveStocks = useMemo(() => {
    const bySymbol = new Map(stocks.map((stock) => [stock.symbol, stock]));
    return LIVE_SYMBOLS.map((symbol) => bySymbol.get(symbol)).filter(Boolean);
  }, [stocks]);

  return (
    <section className="sidebar-section space-y-2">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Live Market</h3>
        <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.45)]" />
      </div>

      <div className="space-y-1 rounded-lg border border-slate-800/70 bg-slate-950/24 p-1.5 shadow-inner shadow-slate-950/40">
        {liveStocks.length > 0 ? (
          liveStocks.map((stock) => <LiveMarketRow key={stock.symbol} stock={stock} />)
        ) : (
          <div className="px-2.5 py-3 text-[11px] font-medium text-slate-500">Loading symbols...</div>
        )}
      </div>
    </section>
  );
};

export default LiveMarketSection;
