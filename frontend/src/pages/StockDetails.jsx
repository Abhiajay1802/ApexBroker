import React, { useState, useEffect, useMemo } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useStockStore } from '../store/useStockStore';
import { useSocket } from '../hooks/useSocket';
import { 
  TrendingUp, 
  TrendingDown, 
  ArrowLeft, 
  Clock, 
  Wallet,
  Briefcase, 
  ShieldAlert,
  Info,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { formatINR, formatINRCompact } from '../utils/currency';

const STOCK_SECTORS = {
  GOOG: 'Technology',
  TSLA: 'Automotive',
  AMZN: 'E-Commerce',
  META: 'Social Media',
  NVDA: 'Semiconductors',
};

const COMPANY_SUMMARIES = {
  GOOG: 'Alphabet Inc. is a multinational technology conglomerate specializing in search, online advertising, cloud computing, computer software, quantum computing, and artificial intelligence.',
  TSLA: 'Tesla, Inc. designs, manufactures, and sells electric vehicles, household-to-grid scale battery energy storage, solar panels and solar roof tiles, and other related products and services.',
  AMZN: 'Amazon.com, Inc. is a multinational technology giant focusing on e-commerce, cloud computing (AWS), online advertising, digital streaming, and artificial intelligence.',
  META: 'Meta Platforms, Inc., doing business as Meta, is a technology conglomerate that operates major social media portals including Facebook, Instagram, WhatsApp, and Threads.',
  NVDA: 'NVIDIA Corporation designs graphics processing units (GPUs) for the gaming and professional markets, as well as system on a chip units (SoCs) for mobile computing and automotive.'
};

const StockDetails = () => {
  const { isConnected: socketConnected } = useSocket();
  const user = useAuthStore((state) => state.user);
  
  const { 
    stocks, 
    historyData, 
    executeTrade, 
    setSelectedSymbol 
  } = useStockStore();

  // Parse ticker from URL pathname
  const symbol = useMemo(() => {
    const parts = window.location.pathname.split('/');
    return (parts[2] || 'TSLA').toUpperCase();
  }, []);

  useEffect(() => {
    setSelectedSymbol(symbol);
  }, [symbol, setSelectedSymbol]);

  const stock = stocks.find(s => s.symbol === symbol);
  const history = historyData[symbol] || [];
  const isPositive = stock ? stock.change >= 0 : true;

  // Tabs for charting interval
  const [timeframe, setTimeframe] = useState('1m'); // '1m' | '5m' | '1h'

  // Trade Form states
  const [tradeType, setTradeType] = useState('BUY'); // 'BUY' | 'SELL'
  const [quantity, setQuantity] = useState(1);
  const [trading, setTrading] = useState(false);
  const [tradeResult, setTradeResult] = useState(null); // { success: boolean, message: string }

  const totalCost = useMemo(() => {
    if (!stock) return 0;
    return parseFloat((stock.price * quantity).toFixed(2));
  }, [stock, quantity]);

  const currentOwned = user?.holdings?.[symbol] || 0;

  // Filter or manipulate history based on timeframe
  const displayHistory = useMemo(() => {
    if (timeframe === '1m') {
      return history;
    }
    // Simulate larger spacing or different intervals
    if (timeframe === '5m') {
      return history.filter((_, idx) => idx % 2 === 0);
    }
    return history.filter((_, idx) => idx % 4 === 0);
  }, [history, timeframe]);

  // Day Range Slider calculation
  const dayRangePercent = useMemo(() => {
    if (!stock || stock.high === stock.low) return 50;
    const pct = ((stock.price - stock.low) / (stock.high - stock.low)) * 100;
    return Math.max(0, Math.min(100, pct));
  }, [stock]);

  const handleExecuteTrade = async (e) => {
    e.preventDefault();
    if (quantity <= 0) return;
    
    setTrading(true);
    setTradeResult(null);

    // Add brief artificial delay to show sleek trading execution loading state
    await new Promise(resolve => setTimeout(resolve, 800));

    const res = await executeTrade(symbol, tradeType, quantity);
    
    setTrading(false);
    if (res.success) {
      setTradeResult({
        success: true,
        message: `Successfully executed ${tradeType} for ${quantity} shares of ${symbol}!`
      });
      setQuantity(1);
    } else {
      setTradeResult({
        success: false,
        message: res.message
      });
    }

    // Clear alert outcome after 4 seconds
    setTimeout(() => {
      setTradeResult(null);
    }, 4000);
  };

  if (!stock) {
    return (
      <div className="glass-panel p-10 rounded-3xl text-center space-y-4 max-w-md mx-auto mt-12 border border-white/5">
        <ShieldAlert className="mx-auto text-rose-500" size={40} />
        <h3 className="text-lg font-bold text-white font-mono">Stock Not Found</h3>
        <p className="text-sm text-slate-400">The symbol "{symbol}" is not supported by this broker client platform.</p>
        <button
          onClick={() => window.navigateTo('/')}
          className="px-5 py-2.5 bg-slate-800 text-slate-200 hover:text-white rounded-xl border border-slate-700 transition"
        >
          Back to Overview
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Navigation & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => window.navigateTo('/')}
            className="p-2.5 bg-slate-900/40 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl border border-slate-800 transition"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-3xl font-black text-white font-mono">{stock.symbol}</span>
              <span className="text-xs px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700/40 text-slate-400 font-bold uppercase tracking-wider">
                {STOCK_SECTORS[stock.symbol]}
              </span>
            </div>
            <p className="text-sm text-slate-400 mt-0.5">{stock.name}</p>
          </div>
        </div>

        {/* Pricing Info */}
        <div className="flex items-baseline space-x-4">
          <span className="text-3xl font-black text-white font-mono">{formatINR(stock.price)}</span>
          <span className={`inline-flex items-center text-sm font-bold font-mono px-2.5 py-0.5 rounded-lg ${
            isPositive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
          }`}>
            {isPositive ? <TrendingUp size={14} className="mr-1" /> : <TrendingDown size={14} className="mr-1" />}
            {isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%
          </span>
        </div>
      </div>

      {/* Main Grid: Chart vs. Trade Ticket */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Chart (Col span 2) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Main Chart Card */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold text-white">Interactive Chart</h3>
                <p className="text-xs text-slate-500 mt-0.5">Real-time prices tracking room</p>
              </div>

              {/* Timeframes Switcher */}
              <div className="flex bg-slate-900 rounded-xl border border-slate-800 p-0.5">
                {['1m', '5m', '1h'].map(t => (
                  <button
                    key={t}
                    onClick={() => setTimeframe(t)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                      timeframe === t 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10' 
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {t.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Recharts AreaChart */}
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={displayHistory} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id={`detailGlow-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={isPositive ? '#10b981' : '#f43f5e'} stopOpacity={0.25}/>
                      <stop offset="95%" stopColor={isPositive ? '#10b981' : '#f43f5e'} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222f47" opacity={0.15} vertical={false} />
                  <XAxis 
                    dataKey="timestamp" 
                    stroke="#475569" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false} 
                  />
                  <YAxis 
                    stroke="#475569" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false} 
                    domain={['auto', 'auto']}
                    tickFormatter={(v) => formatINRCompact(v)}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#151c2c', borderColor: '#222f47', borderRadius: '12px' }}
                    labelStyle={{ color: '#94a3b8', fontSize: '11px', fontWeight: 'bold' }}
                    itemStyle={{ color: '#ffffff', fontSize: '12px', fontFamily: 'monospace' }}
                    formatter={(val) => [formatINR(val), 'Price']}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="price" 
                    stroke={isPositive ? '#10b981' : '#f43f5e'} 
                    strokeWidth={2.5} 
                    fillOpacity={1} 
                    fill={`url(#detailGlow-${symbol})`} 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* OHLC Panel Metrics */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-6">
            <h3 className="text-base font-bold text-white">Daily Ticker Metrics</h3>

            {/* Slider day high/low */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-slate-400 font-mono">
                <span>Low: {formatINR(stock.low)}</span>
                <span>High: {formatINR(stock.high)}</span>
              </div>
              <div className="h-1.5 bg-slate-800 rounded-full w-full relative">
                <div 
                  className={`h-full rounded-full transition-all duration-300 ${isPositive ? 'bg-emerald-500' : 'bg-rose-500'}`} 
                  style={{ width: `${dayRangePercent}%` }}
                ></div>
                <div 
                  className="absolute w-3 h-3 bg-white border border-slate-900 rounded-full top-1/2 transform -translate-y-1/2 -translate-x-1/2 shadow"
                  style={{ left: `${dayRangePercent}%` }}
                ></div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-2">
              <div className="p-4 bg-slate-900/30 rounded-2xl border border-slate-800/40">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Open Price</p>
                <p className="text-lg font-black text-white font-mono mt-1">{formatINR(stock.open)}</p>
              </div>
              <div className="p-4 bg-slate-900/30 rounded-2xl border border-slate-800/40">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">24h High</p>
                <p className="text-lg font-black text-white font-mono mt-1 text-emerald-400">{formatINR(stock.high)}</p>
              </div>
              <div className="p-4 bg-slate-900/30 rounded-2xl border border-slate-800/40">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">24h Low</p>
                <p className="text-lg font-black text-white font-mono mt-1 text-rose-400">{formatINR(stock.low)}</p>
              </div>
              <div className="p-4 bg-slate-900/30 rounded-2xl border border-slate-800/40">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Volume</p>
                <p className="text-lg font-black text-white font-mono mt-1">{(stock.volume || 1250000).toLocaleString()}</p>
              </div>
            </div>
          </div>

        </div>

        {/* Trade Simulator Widget & Company Info */}
        <div className="space-y-8">
          
          {/* Order Ticket */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white">Order Execution</h3>
              <p className="text-xs text-slate-400 mt-0.5">Simulate live market orders</p>
            </div>

            {/* Account purchasing capacities */}
            <div className="grid grid-cols-2 gap-4 py-1.5 px-3 bg-slate-900/40 border border-slate-800/80 rounded-2xl text-xs">
              <div className="flex items-center space-x-1.5 text-slate-400">
                <Wallet size={12} className="text-blue-400" />
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-500">Buying Power</p>
                  <p className="font-bold text-white font-mono">{formatINR(user?.cash)}</p>
                </div>
              </div>
              <div className="flex items-center space-x-1.5 text-slate-400">
                <Briefcase size={12} className="text-emerald-400" />
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-500">Holding Position</p>
                  <p className="font-bold text-white font-mono">{currentOwned} Shares</p>
                </div>
              </div>
            </div>

            {/* Buy / Sell Toggles */}
            <div className="flex p-0.5 bg-slate-900 border border-slate-800 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setTradeType('BUY');
                  setTradeResult(null);
                }}
                className={`flex-1 py-3 text-xs font-black rounded-xl transition ${
                  tradeType === 'BUY'
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                BUY / ASK
              </button>
              <button
                type="button"
                onClick={() => {
                  setTradeType('SELL');
                  setTradeResult(null);
                }}
                className={`flex-1 py-3 text-xs font-black rounded-xl transition ${
                  tradeType === 'SELL'
                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/15'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                SELL / BID
              </button>
            </div>

            {/* Trade Forms */}
            <form onSubmit={handleExecuteTrade} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Quantity (Shares)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-white font-mono text-sm focus:outline-none focus:border-slate-700"
                />
              </div>

              {/* Estimate Calculations */}
              <div className="p-3 bg-slate-900/20 border border-slate-800/80 rounded-2xl space-y-2 text-xs">
                <div className="flex justify-between items-center text-slate-400">
                  <span>Price per Share</span>
                  <span className="font-mono font-bold text-white">{formatINR(stock.price)}</span>
                </div>
                <div className="flex justify-between items-center border-t border-slate-800/60 pt-2 text-slate-300">
                  <span className="font-bold">Estimated Cost</span>
                  <span className="font-mono font-black text-emerald-400">{formatINR(totalCost)}</span>
                </div>
              </div>

              {/* Result alerts feedback notifications */}
              {tradeResult && (
                <div className={`p-3.5 rounded-xl border flex gap-2 items-start text-xs ${
                  tradeResult.success 
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                    : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                }`}>
                  {tradeResult.success ? <CheckCircle size={16} className="shrink-0" /> : <AlertTriangle size={16} className="shrink-0" />}
                  <span>{tradeResult.message}</span>
                </div>
              )}

              {/* Action execute button */}
              <button
                type="submit"
                disabled={trading || quantity <= 0}
                className={`w-full py-4 px-4 flex items-center justify-center font-bold text-sm rounded-xl transition ${
                  trading || quantity <= 0
                    ? 'bg-slate-800 text-slate-500 border border-slate-700/40 cursor-not-allowed'
                    : tradeType === 'BUY'
                      ? 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 shadow-lg shadow-emerald-500/10'
                      : 'bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/10'
                }`}
              >
                {trading ? (
                  <div className="w-5 h-5 border-2 border-slate-950/20 border-t-slate-950 rounded-full animate-spin"></div>
                ) : (
                  <span>Submit {tradeType} Order</span>
                )}
              </button>
            </form>
          </div>

          {/* Company Profile Summary */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-4">
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-300 uppercase tracking-wider">
              <Info size={14} className="text-emerald-400" />
              <span>Company Information</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {COMPANY_SUMMARIES[stock.symbol] || 'Company profile details are currently indexing.'}
            </p>
          </div>

        </div>

      </div>

    </div>
  );
};

export default StockDetails;
