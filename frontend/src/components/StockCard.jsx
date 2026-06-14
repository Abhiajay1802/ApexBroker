import React, { useEffect, useState, useRef } from 'react';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import { Plus, Check, Star, TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import { formatINR } from '../utils/currency';

const StockCard = ({ 
  stock, 
  history = [], 
  isSubscribed, 
  isSelected, 
  holdings = 0,
  onSelect, 
  onToggleSubscription 
}) => {
  const { symbol, name, price, change, changePercent } = stock;
  const [priceFlash, setPriceFlash] = useState(null); // 'up', 'down', or null
  const prevPriceRef = useRef(price);

  useEffect(() => {
    if (price > prevPriceRef.current) {
      setPriceFlash('up');
      const timer = setTimeout(() => setPriceFlash(null), 300);
      return () => clearTimeout(timer);
    } else if (price < prevPriceRef.current) {
      setPriceFlash('down');
      const timer = setTimeout(() => setPriceFlash(null), 300);
      return () => clearTimeout(timer);
    }
    prevPriceRef.current = price;
  }, [price]);

  const isPositive = change >= 0;
  
  // Format holdings total value
  const holdingsValue = holdings * price;

  return (
    <div
      onClick={onSelect}
      className={`glass-panel p-5 rounded-2xl cursor-pointer transition-all duration-300 relative overflow-hidden ${
        isSelected 
          ? 'border-emerald-500/40 bg-slate-800/40 ring-1 ring-emerald-500/20' 
          : 'border-white/5 hover:border-slate-700/50 hover:bg-slate-800/20'
      }`}
    >
      {/* Dynamic Background Glow for Selected Card */}
      {isSelected && (
        <div className={`absolute top-0 right-0 w-24 h-24 rounded-full filter blur-[40px] opacity-10 ${
          isPositive ? 'bg-emerald-500' : 'bg-rose-500'
        }`} />
      )}

      {/* Card Header */}
      <div className="flex justify-between items-start mb-3">
        <div>
          <div className="flex items-center space-x-2">
            <h3 className="text-lg font-bold text-white tracking-wide">{symbol}</h3>
            {isSubscribed && (
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded-md font-semibold flex items-center gap-0.5">
                <Star size={8} fill="currentColor" /> Subbed
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 truncate max-w-[140px]">{name}</p>
        </div>
        
        {/* Toggle Subscription Button */}
        <button
          onClick={(e) => {
            e.stopPropagation(); // Avoid selecting card when toggling sub
            onToggleSubscription(symbol);
          }}
          className={`p-1.5 rounded-lg border transition duration-200 ${
            isSubscribed
              ? 'border-rose-500/30 bg-rose-500/5 text-rose-400 hover:bg-rose-500/15'
              : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-emerald-500/40 hover:text-emerald-400'
          }`}
          title={isSubscribed ? 'Unsubscribe' : 'Subscribe'}
        >
          {isSubscribed ? <Check size={14} /> : <Plus size={14} />}
        </button>
      </div>

      {/* Price & Sparkline Row */}
      <div className="grid grid-cols-2 gap-4 items-center">
        {/* Live Prices */}
        <div className="space-y-1">
          <div 
            className={`text-2xl font-extrabold tracking-tight transition-colors duration-200 ${
              priceFlash === 'up' 
                ? 'text-emerald-400' 
                : priceFlash === 'down' 
                ? 'text-rose-400' 
                : 'text-white'
            }`}
          >
            {formatINR(price)}
          </div>
          
          <div className={`flex items-center text-xs font-semibold ${
            isPositive ? 'text-emerald-400' : 'text-rose-400'
          }`}>
            {isPositive ? <TrendingUp size={12} className="mr-0.5" /> : <TrendingDown size={12} className="mr-0.5" />}
            <span>{isPositive ? '+' : ''}{change.toFixed(2)} ({isPositive ? '+' : ''}{changePercent.toFixed(2)}%)</span>
          </div>
        </div>

        {/* Micro Sparkline */}
        <div className="h-10 w-full">
          {history.length > 1 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <Line
                  type="monotone"
                  dataKey="price"
                  stroke={isPositive ? '#10b981' : '#f43f5e'}
                  strokeWidth={1.5}
                  dot={false}
                  animationDuration={300}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-[10px] text-slate-600">
              No Trend Data
            </div>
          )}
        </div>
      </div>

      {/* Holdings Footer */}
      {holdings > 0 && (
        <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-slate-400 bg-slate-900/40 -mx-5 -mb-5 px-5 py-2.5">
          <div className="flex items-center gap-1.5">
            <Wallet size={12} className="text-slate-500" />
            <span>Position: <strong className="text-slate-300">{holdings}</strong> shares</span>
          </div>
          <span className="font-semibold text-slate-200">
            {formatINR(holdingsValue)}
          </span>
        </div>
      )}
    </div>
  );
};

export default StockCard;
