import React, { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { Briefcase, Plus, Minus, Edit2, Check, Wallet, Percent, PlusCircle } from 'lucide-react';
import { formatINR } from '../utils/currency';

const COLORS = {
  GOOG: '#3b82f6', // Slate blue
  TSLA: '#ef4444', // Red
  AMZN: '#f97316', // Orange
  META: '#06b6d4', // Cyan
  NVDA: '#10b981', // Emerald Green
};

const PortfolioSummary = ({ user, stocks, onUpdateHoldings }) => {
  const [editingSymbol, setEditingSymbol] = useState(null);
  const [tempQty, setTempQty] = useState('');

  const subscriptions = user?.subscriptions || [];
  const holdings = user?.holdings || {};

  // 1. Calculate holdings metrics
  let totalValue = 0;
  let totalChange = 0;
  let totalOpenValue = 0;

  const portfolioItems = subscriptions.map((symbol) => {
    const stock = stocks.find((s) => s.symbol === symbol);
    const shares = holdings[symbol] || 0;
    const price = stock ? stock.price : 0;
    const change = stock ? stock.change : 0;
    const open = stock ? stock.open : price;
    
    const itemValue = shares * price;
    const itemChange = shares * change;
    const itemOpenValue = shares * open;

    totalValue += itemValue;
    totalChange += itemChange;
    totalOpenValue += itemOpenValue;

    return {
      symbol,
      shares,
      price,
      value: itemValue,
      name: stock ? stock.name : symbol,
      color: COLORS[symbol] || '#94a3b8',
    };
  });

  const dailyReturnPercent = totalOpenValue > 0 
    ? (totalChange / totalOpenValue) * 100 
    : 0;
  const isPositive = totalChange >= 0;

  // 2. Prepare data for Pie Chart
  // Filter out assets with 0 shares for better visualization
  const pieData = portfolioItems
    .filter((item) => item.shares > 0)
    .map((item) => ({
      name: item.symbol,
      value: parseFloat(item.value.toFixed(2)),
      color: item.color,
    }));

  const handleEditClick = (symbol, currentQty) => {
    setEditingSymbol(symbol);
    setTempQty(currentQty.toString());
  };

  const handleSaveClick = async (symbol) => {
    const qty = Math.max(0, parseInt(tempQty, 10) || 0);
    const success = await onUpdateHoldings(symbol, qty);
    if (success) {
      setEditingSymbol(null);
    }
  };

  const handleQuickAdjust = async (symbol, currentQty, delta) => {
    const newQty = Math.max(0, currentQty + delta);
    await onUpdateHoldings(symbol, newQty);
  };

  const CustomPieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      const pct = totalValue > 0 ? ((data.value / totalValue) * 100).toFixed(1) : 0;
      return (
        <div className="glass-panel p-2.5 rounded-xl border border-slate-700/50 text-xs">
          <p className="font-bold text-white mb-0.5">{data.name}</p>
          <p className="text-slate-300 font-mono">{formatINR(data.value)} ({pct}%)</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between h-full relative overflow-hidden">
      {/* Portfolio Card Header */}
      <div>
        <div className="flex items-center space-x-2 mb-4">
          <Briefcase size={20} className="text-emerald-400" />
          <h2 className="text-xl font-bold text-white tracking-wide">Portfolio Summary</h2>
        </div>

        {/* Aggregate Value */}
        <div className="space-y-1 mb-6">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total Portfolio Value</p>
          <div className="text-3xl font-black text-white tracking-tight font-mono">
            {formatINR(totalValue)}
          </div>
          <div className={`flex items-center text-xs font-bold ${
            isPositive ? 'text-emerald-400' : 'text-rose-400'
          }`}>
            <span>Daily Return: {isPositive ? '+' : ''}{totalChange.toFixed(2)} ({isPositive ? '+' : ''}{dailyReturnPercent.toFixed(2)}%)</span>
          </div>
        </div>

        {/* Pie Chart Representation */}
        {pieData.length > 0 ? (
          <div className="h-44 w-full mb-6 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomPieTooltip />} />
                <Legend 
                  verticalAlign="middle" 
                  align="right" 
                  layout="vertical"
                  iconSize={8}
                  iconType="circle"
                  wrapperStyle={{ fontSize: '10px', color: '#94a3b8' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-28 flex flex-col items-center justify-center border border-dashed border-slate-800 rounded-xl mb-6 text-center px-4 bg-slate-900/10">
            <Wallet size={24} className="text-slate-600 mb-1.5" />
            <p className="text-xs text-slate-500 font-medium">No assets held yet. Update shares counts below to build your portfolio.</p>
          </div>
        )}
      </div>

      {/* Holdings Adjustments List */}
      <div>
        <h3 className="text-xs uppercase font-extrabold tracking-wider text-slate-400 mb-3">Adjust Holdings</h3>
        <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
          {portfolioItems.length > 0 ? (
            portfolioItems.map((item) => (
              <div 
                key={item.symbol} 
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/40 border border-white/5 hover:border-slate-800 transition duration-150"
              >
                {/* Info */}
                <div className="flex items-center space-x-2.5">
                  <div 
                    className="w-2.5 h-2.5 rounded-full" 
                    style={{ backgroundColor: item.color }} 
                  />
                  <div>
                    <div className="text-xs font-bold text-white">{item.symbol}</div>
                    <div className="text-[10px] text-slate-400 font-medium">
                      {item.shares} {item.shares === 1 ? 'share' : 'shares'}
                    </div>
                  </div>
                </div>

                {/* Edit Section */}
                <div className="flex items-center space-x-2">
                  {editingSymbol === item.symbol ? (
                    <div className="flex items-center space-x-1">
                      <input
                        type="number"
                        min="0"
                        value={tempQty}
                        onChange={(e) => setTempQty(e.target.value)}
                        className="w-14 px-2 py-0.5 text-xs text-center font-bold bg-slate-800 border border-emerald-500 rounded text-white focus:outline-none"
                      />
                      <button
                        onClick={() => handleSaveClick(item.symbol)}
                        className="p-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded transition"
                      >
                        <Check size={12} />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handleQuickAdjust(item.symbol, item.shares, -1)}
                        className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700/60"
                        title="Decrease by 1"
                      >
                        <Minus size={10} />
                      </button>
                      <button
                        onClick={() => handleQuickAdjust(item.symbol, item.shares, 1)}
                        className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700/60"
                        title="Increase by 1"
                      >
                        <Plus size={10} />
                      </button>
                      <button
                        onClick={() => handleEditClick(item.symbol, item.shares)}
                        className="p-1 text-slate-500 hover:text-white transition"
                        title="Edit Custom Amount"
                      >
                        <Edit2 size={10} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-4 text-xs text-slate-500 font-medium">
              Subscribe to stocks above to customize holdings.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PortfolioSummary;
