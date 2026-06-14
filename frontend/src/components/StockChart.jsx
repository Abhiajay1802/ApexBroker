import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowUpRight, ArrowDownRight, RefreshCw, BarChart2 } from 'lucide-react';
import { formatINR, formatINRCompact } from '../utils/currency';

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-panel p-3 rounded-xl border border-slate-700/60 shadow-xl text-xs">
        <p className="text-slate-400 mb-1">{payload[0].payload.timestamp}</p>
        <p className="text-white font-extrabold text-sm">{formatINR(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

const StockChart = ({ stock, history = [] }) => {
  if (!stock) {
    return (
      <div className="glass-panel p-6 rounded-2xl h-[420px] flex flex-col items-center justify-center text-slate-400">
        <BarChart2 size={40} className="text-slate-600 mb-3" />
        <p className="text-sm font-semibold">Select a stock to view live trend charts</p>
      </div>
    );
  }

  const { symbol, name, price, change, changePercent, open, high, low } = stock;
  const isPositive = change >= 0;

  // Calculate min/max domain dynamically for nice chart padding
  const prices = history.map(d => d.price);
  const minPrice = prices.length ? Math.min(...prices) : price;
  const maxPrice = prices.length ? Math.max(...prices) : price;
  const pricePadding = (maxPrice - minPrice) * 0.1 || 1.0;

  const yDomain = [
    parseFloat((minPrice - pricePadding).toFixed(2)),
    parseFloat((maxPrice + pricePadding).toFixed(2))
  ];

  return (
    <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
      {/* Background glow matching asset trend */}
      <div className={`absolute -top-20 -left-20 w-44 h-44 rounded-full filter blur-[80px] opacity-10 ${
        isPositive ? 'bg-emerald-500' : 'bg-rose-500'
      }`} />

      {/* Chart Header Details */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 relative z-10">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-[10px] bg-slate-800 text-slate-400 border border-slate-700/50 px-2 py-0.5 rounded font-mono uppercase font-semibold">
              Live Feed
            </span>
            <h2 className="text-2xl font-bold text-white tracking-wide">{symbol}</h2>
          </div>
          <p className="text-sm text-slate-400 font-medium">{name}</p>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-3xl font-black text-white tracking-tight">
              {formatINR(price)}
            </div>
            <div className={`flex items-center justify-end text-sm font-bold ${
              isPositive ? 'text-emerald-400' : 'text-rose-400'
            }`}>
              {isPositive ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
              <span>{isPositive ? '+' : ''}{change.toFixed(2)} ({isPositive ? '+' : ''}{changePercent.toFixed(2)}%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Graph Area */}
      <div className="h-[240px] w-full relative z-10">
        {history.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history} margin={{ top: 10, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isPositive ? '#10b981' : '#f43f5e'} stopOpacity={0.25}/>
                  <stop offset="95%" stopColor={isPositive ? '#10b981' : '#f43f5e'} stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.03)" vertical={false} />
              <XAxis 
                dataKey="timestamp" 
                stroke="#64748b" 
                fontSize={10}
                tickLine={false}
                axisLine={false}
                dy={10}
              />
              <YAxis 
                domain={yDomain}
                stroke="#64748b"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => formatINRCompact(val)}
                dx={-5}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                dataKey="price" 
                stroke={isPositive ? '#10b981' : '#f43f5e'} 
                strokeWidth={2} 
                fillOpacity={1} 
                fill="url(#colorPrice)" 
                animationDuration={300}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-500">
            <RefreshCw size={24} className="animate-spin mb-2 text-emerald-500" />
            <p className="text-xs">Buffering price feeds...</p>
          </div>
        )}
      </div>

      {/* Stats Summary Panel */}
      <div className="grid grid-cols-3 gap-2 mt-6 pt-5 border-t border-white/5 relative z-10 text-center">
        <div className="space-y-1">
          <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Open</p>
          <p className="text-sm font-semibold text-slate-200">{formatINR(open)}</p>
        </div>
        <div className="space-y-1 border-x border-white/5">
          <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">High</p>
          <p className="text-sm font-semibold text-emerald-400">{formatINR(high)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Low</p>
          <p className="text-sm font-semibold text-rose-400">{formatINR(low)}</p>
        </div>
      </div>
    </div>
  );
};

export default StockChart;
