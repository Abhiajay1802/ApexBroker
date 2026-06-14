import React, { useEffect, useMemo } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useStockStore } from '../store/useStockStore';
import { useSocket } from '../hooks/useSocket';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Briefcase, 
  Clock, 
  Flame, 
  Activity, 
  ArrowRight,
  HelpCircle,
  AlertCircle
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, AreaChart, Area, XAxis, YAxis } from 'recharts';
import { formatINR, formatINRCompact, INITIAL_VIRTUAL_CASH } from '../utils/currency';

const Dashboard = () => {
  // Sync socket
  const { isConnected: socketConnected } = useSocket();

  const user = useAuthStore((state) => state.user);
  const {
    stocks,
    loading,
    error,
    lastUpdated,
    fetchStocks,
    setSelectedSymbol,
  } = useStockStore();

  useEffect(() => {
    fetchStocks();
  }, [fetchStocks]);

  // Calculate portfolio stats
  const portfolioStats = useMemo(() => {
    if (!user || !stocks || stocks.length === 0) {
      return { holdingsValue: 0, totalValue: 0, dailyChange: 0, dailyChangePercent: 0, holdingsList: [] };
    }

    let holdingsValue = 0;
    let holdingsList = [];
    const holdings = user.holdings || {};

    Object.keys(holdings).forEach((symbol) => {
      const qty = holdings[symbol] || 0;
      if (qty > 0) {
        const stockInfo = stocks.find((s) => s.symbol === symbol);
        const currentPrice = stockInfo ? stockInfo.price : 0;
        const prevPrice = stockInfo ? (stockInfo.price - stockInfo.change) : 0;
        
        const value = qty * currentPrice;
        const prevValue = qty * prevPrice;
        
        holdingsValue += value;
        holdingsList.push({
          symbol,
          qty,
          value,
          prevValue,
          change: stockInfo ? stockInfo.change : 0,
          changePercent: stockInfo ? stockInfo.changePercent : 0,
          currentPrice
        });
      }
    });

    const totalValue = user.cash + holdingsValue;
    const initialFunds = INITIAL_VIRTUAL_CASH;
    const totalGainLoss = totalValue - initialFunds;
    const totalGainLossPercent = (totalGainLoss / initialFunds) * 100;

    // Calculate daily changes for holdings
    let prevTotalHoldingsValue = 0;
    holdingsList.forEach(item => {
      prevTotalHoldingsValue += item.prevValue;
    });
    const totalDailyChange = holdingsValue - prevTotalHoldingsValue;
    const totalDailyChangePercent = prevTotalHoldingsValue > 0 ? (totalDailyChange / (user.cash + prevTotalHoldingsValue)) * 100 : 0;

    return {
      holdingsValue,
      totalValue,
      totalGainLoss,
      totalGainLossPercent,
      dailyChange: totalDailyChange,
      dailyChangePercent: totalDailyChangePercent,
      holdingsList
    };
  }, [user, stocks]);

  // Allocation data for Pie Chart
  const allocationData = useMemo(() => {
    if (!user) return [];
    const data = [
      { name: 'Available Cash', value: user.cash, color: '#3b82f6' }
    ];

    portfolioStats.holdingsList.forEach(hold => {
      // Pick random pretty color or deterministic color
      const colors = {
        GOOG: '#ea4335',
        TSLA: '#cc0000',
        AMZN: '#ff9900',
        META: '#0668e1',
        NVDA: '#76b900'
      };
      data.push({
        name: hold.symbol,
        value: hold.value,
        color: colors[hold.symbol] || '#10b981'
      });
    });

    return data;
  }, [user, portfolioStats]);

  // Top Gainers / Losers
  const movers = useMemo(() => {
    if (!stocks || stocks.length === 0) return { gainers: [], losers: [] };
    const sorted = [...stocks].sort((a, b) => b.changePercent - a.changePercent);
    return {
      gainers: sorted.slice(0, 2),
      losers: sorted.slice(-2).reverse()
    };
  }, [stocks]);

  // Simulated growth chart data
  const growthData = useMemo(() => {
    // Generate a pretty curve starting at 100k going to total value
    const dataPoints = [];
    const val = portfolioStats.totalValue || INITIAL_VIRTUAL_CASH;
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const fraction = i / steps;
      const noise = (Math.sin(fraction * Math.PI * 2) * 166000) * (i > 0 && i < steps ? 1 : 0);
      const interpolated = INITIAL_VIRTUAL_CASH + (val - INITIAL_VIRTUAL_CASH) * fraction + noise;
      dataPoints.push({
        name: `Day ${i}`,
        value: parseFloat(interpolated.toFixed(2))
      });
    }
    return dataPoints;
  }, [portfolioStats.totalValue]);

  if (loading && stocks.length === 0) {
    return (
      <div className="flex flex-col space-y-6 animate-pulse">
        <div className="h-10 bg-slate-800 rounded-lg w-1/4"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="h-32 bg-slate-800 rounded-2xl"></div>
          <div className="h-32 bg-slate-800 rounded-2xl"></div>
          <div className="h-32 bg-slate-800 rounded-2xl"></div>
          <div className="h-32 bg-slate-800 rounded-2xl"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="h-96 bg-slate-800 rounded-3xl lg:col-span-2"></div>
          <div className="h-96 bg-slate-800 rounded-3xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top Welcome Title Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Console Overview</h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time multi-asset brokerage account simulator.
          </p>
        </div>
        {lastUpdated && (
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400 bg-slate-800/40 border border-slate-700/30 px-3.5 py-2 rounded-xl">
            <Clock size={13} className="text-emerald-400 animate-pulse" />
            <span>Feed Active • Sync: {lastUpdated.toLocaleTimeString()}</span>
          </div>
        )}
      </div>

      {/* Live Running Stock Ticker Marquee */}
      <div className="glass-panel py-3.5 px-6 rounded-2xl border border-white/5 overflow-hidden relative">
        <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-darkBg to-transparent z-10"></div>
        <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-darkBg to-transparent z-10"></div>
        <div className="flex space-x-12 animate-[marquee_25s_linear_infinite] whitespace-nowrap items-center w-full">
          {stocks.map((stock) => (
            <div 
              key={stock.symbol} 
              onClick={() => {
                setSelectedSymbol(stock.symbol);
                window.navigateTo(`/stock/${stock.symbol}`);
              }}
              className="inline-flex items-center space-x-2 cursor-pointer hover:text-emerald-400 transition"
            >
              <span className="font-bold text-sm text-white font-mono">{stock.symbol}</span>
              <span className="text-xs text-slate-300 font-mono">{formatINR(stock.price)}</span>
              <span className={`inline-flex items-center text-xs font-semibold font-mono ${stock.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {stock.change >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
              </span>
            </div>
          ))}
          {/* Duplicate for seamless infinite loop */}
          {stocks.map((stock) => (
            <div 
              key={`${stock.symbol}-dup`}
              onClick={() => {
                setSelectedSymbol(stock.symbol);
                window.navigateTo(`/stock/${stock.symbol}`);
              }}
              className="inline-flex items-center space-x-2 cursor-pointer hover:text-emerald-400 transition"
            >
              <span className="font-bold text-sm text-white font-mono">{stock.symbol}</span>
              <span className="text-xs text-slate-300 font-mono">{formatINR(stock.price)}</span>
              <span className={`inline-flex items-center text-xs font-semibold font-mono ${stock.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {stock.change >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 4-Column Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Net Worth */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 relative overflow-hidden flex flex-col justify-between h-36">
          <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-500/5 rounded-full blur-xl"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Account Value</p>
              <h3 className="text-2xl font-black text-white font-mono mt-1">
                {formatINR(portfolioStats.totalValue)}
              </h3>
            </div>
            <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
              <Briefcase size={18} />
            </div>
          </div>
          <div className="flex items-center space-x-1.5 text-xs">
            <span className={`inline-flex items-center font-bold font-mono ${portfolioStats.totalGainLoss >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {portfolioStats.totalGainLoss >= 0 ? <TrendingUp size={12} className="mr-0.5" /> : <TrendingDown size={12} className="mr-0.5" />}
              {portfolioStats.totalGainLoss >= 0 ? '+' : ''}{portfolioStats.totalGainLossPercent.toFixed(2)}%
            </span>
            <span className="text-slate-500">All-Time</span>
          </div>
        </div>

        {/* Cash Balance */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 relative overflow-hidden flex flex-col justify-between h-36">
          <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500/5 rounded-full blur-xl"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Simulated Cash</p>
              <h3 className="text-2xl font-black text-white font-mono mt-1">
                {formatINR(user?.cash)}
              </h3>
            </div>
            <div className="p-2.5 bg-blue-500/10 rounded-xl text-blue-400 border border-blue-500/20">
              <Wallet size={18} />
            </div>
          </div>
          <div className="text-xs text-slate-400">
            Available buying power
          </div>
        </div>

        {/* Today's Gain */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 relative overflow-hidden flex flex-col justify-between h-36">
          <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-500/5 rounded-full blur-xl"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Daily Return</p>
              <h3 className={`text-2xl font-black font-mono mt-1 ${portfolioStats.dailyChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {portfolioStats.dailyChange >= 0 ? '+' : ''}{formatINR(portfolioStats.dailyChange)}
              </h3>
            </div>
            <div className={`p-2.5 rounded-xl border ${portfolioStats.dailyChange >= 0 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
              {portfolioStats.dailyChange >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
            </div>
          </div>
          <div className="flex items-center space-x-1">
            <span className={`font-bold font-mono text-xs ${portfolioStats.dailyChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {portfolioStats.dailyChange >= 0 ? '+' : ''}{portfolioStats.dailyChangePercent.toFixed(2)}%
            </span>
            <span className="text-slate-500 text-xs">Today</span>
          </div>
        </div>

        {/* Holdings Value */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 relative overflow-hidden flex flex-col justify-between h-36">
          <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-500/5 rounded-full blur-xl"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Invested Capital</p>
              <h3 className="text-2xl font-black text-white font-mono mt-1">
                {formatINR(portfolioStats.holdingsValue)}
              </h3>
            </div>
            <div className="p-2.5 bg-indigo-500/10 rounded-xl text-indigo-400 border border-indigo-500/20">
              <Briefcase size={18} />
            </div>
          </div>
          <div className="text-xs text-slate-400">
            {portfolioStats.holdingsList.length} Active Positions
          </div>
        </div>

      </div>

      {/* Main Double Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side (Col span 2) - Performance Graph & Watchlist Preview */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Equity Performance Chart */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-bold text-white">Equity Growth Trend</h3>
                <p className="text-xs text-slate-400 mt-0.5">Performance tracking from registration base</p>
              </div>
              <span className="text-xs px-2.5 py-1 bg-slate-800 text-slate-300 border border-slate-700/50 rounded-lg font-semibold font-sans">
                Simulated Data
              </span>
            </div>

            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={growthData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="equityGlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} domain={['auto', 'auto']} tickFormatter={formatINRCompact} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#151c2c', borderColor: '#222f47', borderRadius: '12px' }}
                    labelStyle={{ color: '#94a3b8', fontSize: '11px', fontWeight: 'bold' }}
                    itemStyle={{ color: '#ffffff', fontSize: '12px', fontFamily: 'monospace' }}
                    formatter={(val) => [formatINR(val), 'Portfolio Value']}
                  />
                  <Area type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#equityGlow)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Watchlist Preview Panel */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h3 className="text-lg font-bold text-white">Watchlist Feeds</h3>
                <p className="text-xs text-slate-400 mt-0.5">Subscribed real-time streaming stocks</p>
              </div>
              <button 
                onClick={() => window.navigateTo('/watchlist')}
                className="text-xs flex items-center space-x-1 text-emerald-400 hover:text-emerald-300 font-bold hover:underline transition"
              >
                <span>Edit Subscriptions</span>
                <ArrowRight size={14} />
              </button>
            </div>

            {user?.subscriptions?.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/20 border border-dashed border-slate-800/80 rounded-2xl space-y-2">
                <AlertCircle className="mx-auto text-slate-500" size={32} />
                <h4 className="text-sm font-bold text-white">No active stock subscriptions</h4>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">Subscribe to stock feeds on the Markets page to receive instant prices updates.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/60 max-h-[260px] overflow-y-auto pr-1">
                {stocks
                  .filter(s => user?.subscriptions?.includes(s.symbol))
                  .map(stock => (
                    <div 
                      key={stock.symbol}
                      onClick={() => {
                        setSelectedSymbol(stock.symbol);
                        window.navigateTo(`/stock/${stock.symbol}`);
                      }}
                      className="py-3.5 flex items-center justify-between cursor-pointer hover:bg-slate-800/20 px-2 rounded-xl transition"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700/40 flex items-center justify-center font-bold text-sm text-slate-300 font-mono">
                          {stock.symbol.charAt(0)}
                        </div>
                        <div>
                          <h4 className="text-sm font-extrabold text-white font-mono">{stock.symbol}</h4>
                          <p className="text-[11px] text-slate-400">{stock.name}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-white font-mono">{formatINR(stock.price)}</p>
                        <span className={`inline-flex items-center text-[10px] font-bold font-mono px-1.5 py-0.5 rounded ${stock.change >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                          {stock.change >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
                        </span>
                      </div>
                    </div>
                  ))
                }
              </div>
            )}
          </div>

        </div>

        {/* Right Side (Col span 1) - Asset Allocation & Top Movers */}
        <div className="space-y-8">
          
          {/* Asset Allocation Pie Card */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 flex flex-col justify-between h-[390px]">
            <div>
              <h3 className="text-lg font-bold text-white">Asset Allocation</h3>
              <p className="text-xs text-slate-400 mt-0.5">Asset diversification breakdown</p>
            </div>

            <div className="h-48 w-full relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#151c2c', borderColor: '#222f47', borderRadius: '12px' }}
                    itemStyle={{ color: '#ffffff', fontSize: '12px', fontFamily: 'monospace' }}
                    formatter={(val) => [formatINR(val), 'Allocated']}
                  />
                  <Pie
                    data={allocationData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {allocationData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Equity</span>
                <span className="text-lg font-black text-white font-mono">{formatINRCompact(portfolioStats.totalValue)}</span>
              </div>
            </div>

            {/* Pie Legends list */}
            <div className="grid grid-cols-2 gap-2 max-h-[80px] overflow-y-auto pr-1">
              {allocationData.map((entry, index) => {
                const percent = ((entry.value / portfolioStats.totalValue) * 100) || 0;
                return (
                  <div key={entry.name} className="flex items-center space-x-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }}></span>
                    <span className="text-slate-400 truncate max-w-[65px] font-mono font-bold">{entry.name}</span>
                    <span className="text-white font-mono font-semibold">{percent.toFixed(0)}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Market Movers Card */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-5">
            <div>
              <h3 className="text-lg font-bold text-white">Top Movers</h3>
              <p className="text-xs text-slate-400 mt-0.5">Highest daily index price swings</p>
            </div>

            <div className="space-y-4">
              {/* Gainers */}
              <div className="space-y-2">
                <div className="flex items-center space-x-1 text-xs text-emerald-400 font-bold uppercase tracking-wider">
                  <Flame size={12} />
                  <span>Daily Gainers</span>
                </div>
                
                {movers.gainers.map(stock => (
                  <div 
                    key={stock.symbol}
                    onClick={() => {
                      setSelectedSymbol(stock.symbol);
                      window.navigateTo(`/stock/${stock.symbol}`);
                    }}
                    className="flex justify-between items-center p-2 rounded-xl hover:bg-slate-800/30 cursor-pointer border border-transparent hover:border-emerald-500/10 transition"
                  >
                    <span className="text-xs font-black text-white font-mono">{stock.symbol}</span>
                    <div className="flex items-center space-x-3 text-right">
                      <span className="text-xs font-mono font-semibold text-slate-300">{formatINR(stock.price)}</span>
                      <span className="text-xs font-mono font-bold text-emerald-400">+{stock.changePercent.toFixed(2)}%</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Losers */}
              <div className="space-y-2">
                <div className="flex items-center space-x-1 text-xs text-rose-400 font-bold uppercase tracking-wider">
                  <TrendingDown size={12} />
                  <span>Daily Losers</span>
                </div>

                {movers.losers.map(stock => (
                  <div 
                    key={stock.symbol}
                    onClick={() => {
                      setSelectedSymbol(stock.symbol);
                      window.navigateTo(`/stock/${stock.symbol}`);
                    }}
                    className="flex justify-between items-center p-2 rounded-xl hover:bg-slate-800/30 cursor-pointer border border-transparent hover:border-rose-500/10 transition"
                  >
                    <span className="text-xs font-black text-white font-mono">{stock.symbol}</span>
                    <div className="flex items-center space-x-3 text-right">
                      <span className="text-xs font-mono font-semibold text-slate-300">{formatINR(stock.price)}</span>
                      <span className="text-xs font-mono font-bold text-rose-400">{stock.changePercent.toFixed(2)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Connection Logs preview activity summary */}
          <div className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400">
                <Activity size={16} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Recent Activities</h4>
                <p className="text-[10px] text-slate-400 mt-0.5">Audit log timeline</p>
              </div>
            </div>
            <button
              onClick={() => window.navigateTo('/activity')}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700/55 transition"
            >
              <ArrowRight size={14} />
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};

export default Dashboard;
