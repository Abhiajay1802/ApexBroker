import React, { useState, useMemo } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useStockStore } from '../store/useStockStore';
import { useSocket } from '../hooks/useSocket';
import { Search, Star, Radio, ArrowUpRight, ArrowDownRight, Activity } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { formatINR } from '../utils/currency';

const SECTORS = {
  ALL: 'All Sectors',
  TECH: 'Technology',
  AUTO: 'Automotive',
  COMMERCE: 'E-Commerce',
  SOCIAL: 'Social Media',
  SEMI: 'Semiconductors'
};

const STOCK_SECTORS = {
  GOOG: SECTORS.TECH,
  TSLA: SECTORS.AUTO,
  AMZN: SECTORS.COMMERCE,
  META: SECTORS.SOCIAL,
  NVDA: SECTORS.SEMI
};

const Markets = () => {
  const { isConnected: socketConnected } = useSocket();
  const user = useAuthStore((state) => state.user);
  const { stocks, historyData, toggleSubscription, setSelectedSymbol } = useStockStore();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSector, setSelectedSector] = useState(SECTORS.ALL);

  // Filter stocks by search query & sector
  const filteredStocks = useMemo(() => {
    return stocks.filter((stock) => {
      const sector = STOCK_SECTORS[stock.symbol] || '';
      const matchesSearch = 
        stock.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
        stock.name.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesSector = 
        selectedSector === SECTORS.ALL || 
        sector === selectedSector;
      
      return matchesSearch && matchesSector;
    });
  }, [stocks, searchTerm, selectedSector]);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Markets Discovery</h1>
          <p className="text-sm text-slate-400 mt-1">
            Browse and explore live indices and sector benchmarks.
          </p>
        </div>
      </div>

      {/* Control Bar: Search & Sector Tabs */}
      <div className="flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
        {/* Search */}
        <div className="relative max-w-md w-full">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Search stock symbol, company name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-900/40 text-slate-100 border border-slate-800/80 rounded-2xl focus:outline-none focus:border-emerald-500/50 transition font-medium text-sm placeholder:text-slate-500"
          />
        </div>

        {/* Sector Tabs */}
        <div className="flex flex-wrap gap-2 overflow-x-auto">
          {Object.values(SECTORS).map((sector) => (
            <button
              key={sector}
              onClick={() => setSelectedSector(sector)}
              className={`px-4 py-2 text-xs font-bold rounded-xl border transition ${
                selectedSector === sector
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-slate-900/20 text-slate-400 border-slate-800/60 hover:text-slate-200'
              }`}
            >
              {sector}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Stock Cards */}
      {filteredStocks.length === 0 ? (
        <div className="glass-panel p-16 rounded-3xl text-center space-y-4 border border-white/5">
          <div className="w-16 h-16 bg-slate-800/50 rounded-2xl border border-slate-700/40 flex items-center justify-center mx-auto text-slate-400">
            <Search size={28} />
          </div>
          <h3 className="text-lg font-bold text-white">No results found</h3>
          <p className="text-sm text-slate-400 max-w-sm mx-auto">
            Try adjusting your search keywords or filter settings.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStocks.map((stock) => {
            const isSubscribed = user?.subscriptions?.includes(stock.symbol) || false;
            const history = historyData[stock.symbol] || [];
            const isPositive = stock.change >= 0;
            const sector = STOCK_SECTORS[stock.symbol] || 'General';

            return (
              <div 
                key={stock.symbol}
                className={`glass-panel p-6 rounded-3xl border transition-all duration-300 relative flex flex-col justify-between group h-72 ${
                  isSubscribed 
                    ? 'border-white/5 hover:border-emerald-500/20 hover:shadow-emerald-500/5' 
                    : 'border-white/5 opacity-80 hover:opacity-100 hover:border-slate-700/60'
                }`}
              >
                {/* Top Header Card */}
                <div>
                  <div className="flex justify-between items-start">
                    <div 
                      onClick={() => {
                        setSelectedSymbol(stock.symbol);
                        window.navigateTo(`/stock/${stock.symbol}`);
                      }}
                      className="cursor-pointer"
                    >
                      <span className="text-xs px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700/40 text-slate-400 font-bold uppercase tracking-wider">
                        {sector}
                      </span>
                      <h3 className="text-xl font-black text-white font-mono mt-2 flex items-center group-hover:text-emerald-400 transition">
                        {stock.symbol}
                        <ArrowUpRight size={14} className="ml-1 opacity-0 group-hover:opacity-100 transition duration-300 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </h3>
                      <p className="text-xs text-slate-400 font-medium truncate max-w-[150px]">{stock.name}</p>
                    </div>

                    {/* Subscription Toggle */}
                    <button
                      onClick={() => toggleSubscription(stock.symbol)}
                      className={`p-2 rounded-xl border transition ${
                        isSubscribed
                          ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-slate-800 hover:text-slate-400 hover:border-slate-700/40'
                          : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/20'
                      }`}
                      title={isSubscribed ? 'Unwatch Feed' : 'Watch Feed'}
                    >
                      <Star size={16} fill={isSubscribed ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  {/* Pricing info */}
                  <div className="mt-5 flex items-baseline justify-between">
                    <div>
                      <span className="text-2xl font-black text-white font-mono">
                        {formatINR(stock.price)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1">
                      {isPositive ? (
                        <span className="inline-flex items-center text-xs font-bold text-emerald-400 font-mono">
                          +{stock.changePercent.toFixed(2)}%
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-xs font-bold text-rose-400 font-mono">
                          {stock.changePercent.toFixed(2)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Micro Sparkline Preview */}
                <div className="h-16 w-full mt-4">
                  {isSubscribed ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={history} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id={`glow-${stock.symbol}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={isPositive ? '#10b981' : '#f43f5e'} stopOpacity={0.15}/>
                            <stop offset="95%" stopColor={isPositive ? '#10b981' : '#f43f5e'} stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <Area 
                          type="monotone" 
                          dataKey="price" 
                          stroke={isPositive ? '#10b981' : '#f43f5e'} 
                          strokeWidth={1.8} 
                          fillOpacity={1} 
                          fill={`url(#glow-${stock.symbol})`} 
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center border border-dashed border-slate-800/60 rounded-xl bg-slate-900/10">
                      <span className="text-[10px] text-slate-500 font-semibold tracking-wider uppercase flex items-center space-x-1">
                        <Activity size={10} className="mr-1" />
                        <span>Price stream paused</span>
                      </span>
                    </div>
                  )}
                </div>

                {/* Quick actions bar */}
                <div className="mt-4 pt-3.5 border-t border-slate-800/40 flex justify-between items-center">
                  <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider font-mono">
                    Vol: {(stock.volume || 1250000).toLocaleString()}
                  </div>
                  <button
                    onClick={() => {
                      setSelectedSymbol(stock.symbol);
                      window.navigateTo(`/stock/${stock.symbol}`);
                    }}
                    className="text-xs font-bold text-emerald-400 hover:text-emerald-300 transition hover:underline"
                  >
                    Open Terminal
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Markets;
