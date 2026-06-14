import React, { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useStockStore } from '../store/useStockStore';
import { useSocket } from '../hooks/useSocket';
import { Star, Trash2, Bell, TrendingUp, TrendingDown, ArrowUpRight, Plus, HelpCircle } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { formatINR } from '../utils/currency';

const Watchlist = () => {
  const { isConnected: socketConnected } = useSocket();
  const user = useAuthStore((state) => state.user);
  const { stocks, historyData, toggleSubscription, createAlert, setSelectedSymbol } = useStockStore();

  const [alertTargetPrice, setAlertTargetPrice] = useState('');
  const [alertCondition, setAlertCondition] = useState('>=');
  const [activeAlertSymbol, setActiveAlertSymbol] = useState(null);

  // Subscribed stocks
  const watchedStocks = stocks.filter((stock) => user?.subscriptions?.includes(stock.symbol));

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    if (!activeAlertSymbol || !alertTargetPrice) return;
    
    const price = parseFloat(alertTargetPrice);
    if (isNaN(price) || price <= 0) return;

    const res = await createAlert(activeAlertSymbol, price, alertCondition);
    if (res.success) {
      setAlertTargetPrice('');
      setActiveAlertSymbol(null);
      // Let the user know via simple UI or notification
    } else {
      alert(res.message);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">My Watchlist</h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time tracking of indices subscribed for live data stream rooms.
          </p>
        </div>
      </div>

      {watchedStocks.length === 0 ? (
        <div className="glass-panel p-16 rounded-3xl text-center space-y-4 border border-white/5">
          <div className="w-16 h-16 bg-slate-800/50 rounded-2xl border border-slate-700/40 flex items-center justify-center mx-auto text-slate-400">
            <Star size={28} />
          </div>
          <h3 className="text-lg font-bold text-white">Your watchlist is empty</h3>
          <p className="text-sm text-slate-400 max-w-sm mx-auto">
            You are not subscribed to any stocks. Visit the Markets page to select tickers and initiate real-time socket connections.
          </p>
          <button
            onClick={() => window.navigateTo('/markets')}
            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl transition duration-200"
          >
            Explore Markets
          </button>
        </div>
      ) : (
        <div className="glass-panel rounded-3xl border border-white/5 overflow-hidden">
          {/* Responsive Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 text-[10px] uppercase font-extrabold text-slate-500 tracking-wider">
                  <th className="py-4 px-6">Asset</th>
                  <th className="py-4 px-6 text-right">Last Price</th>
                  <th className="py-4 px-6 text-right">Change</th>
                  <th className="py-4 px-6 text-center max-w-[120px] hidden md:table-cell">Trend (30s)</th>
                  <th className="py-4 px-6 text-right">Quick Automation</th>
                  <th className="py-4 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {watchedStocks.map((stock) => {
                  const history = historyData[stock.symbol] || [];
                  const isPositive = stock.change >= 0;
                  const isAlertFormOpen = activeAlertSymbol === stock.symbol;

                  return (
                    <React.Fragment key={stock.symbol}>
                      <tr className="hover:bg-slate-800/10 transition group">
                        
                        {/* Company / Asset details */}
                        <td className="py-4.5 px-6">
                          <div 
                            onClick={() => {
                              setSelectedSymbol(stock.symbol);
                              window.navigateTo(`/stock/${stock.symbol}`);
                            }}
                            className="flex items-center space-x-3.5 cursor-pointer"
                          >
                            <div className="w-10 h-10 rounded-2xl bg-slate-900 border border-slate-800/80 flex items-center justify-center font-bold text-slate-300 font-mono shadow-inner group-hover:text-emerald-400 group-hover:border-emerald-500/25 transition">
                              {stock.symbol}
                            </div>
                            <div>
                              <h4 className="text-sm font-extrabold text-white font-sans flex items-center">
                                {stock.name}
                                <ArrowUpRight size={12} className="ml-1 text-slate-500 opacity-0 group-hover:opacity-100 transition" />
                              </h4>
                              <p className="text-[10px] text-slate-500 font-semibold tracking-wider font-mono">INDEX • INR</p>
                            </div>
                          </div>
                        </td>

                        {/* Current price */}
                        <td className="py-4.5 px-6 text-right font-mono font-bold text-white text-sm">
                          <span className={`px-2 py-1 rounded transition duration-200 ${
                            isPositive ? 'selection:bg-emerald-500/30' : 'selection:bg-rose-500/30'
                          }`}>
                            {formatINR(stock.price)}
                          </span>
                        </td>

                        {/* Percent Change */}
                        <td className="py-4.5 px-6 text-right">
                          <span className={`inline-flex items-center text-xs font-bold font-mono px-2 py-0.5 rounded-lg ${
                            isPositive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                          }`}>
                            {isPositive ? <TrendingUp size={11} className="mr-1" /> : <TrendingDown size={11} className="mr-1" />}
                            {isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%
                          </span>
                        </td>

                        {/* Sparkline mini-graph */}
                        <td className="py-4.5 px-6 max-w-[120px] hidden md:table-cell">
                          <div className="h-9 w-28 mx-auto">
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={history}>
                                <defs>
                                  <linearGradient id={`spark-${stock.symbol}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={isPositive ? '#10b981' : '#f43f5e'} stopOpacity={0.1}/>
                                    <stop offset="95%" stopColor={isPositive ? '#10b981' : '#f43f5e'} stopOpacity={0}/>
                                  </linearGradient>
                                </defs>
                                <Area
                                  type="monotone"
                                  dataKey="price"
                                  stroke={isPositive ? '#10b981' : '#f43f5e'}
                                  strokeWidth={1.5}
                                  fillOpacity={1}
                                  fill={`url(#spark-${stock.symbol})`}
                                />
                              </AreaChart>
                            </ResponsiveContainer>
                          </div>
                        </td>

                        {/* Quick automation / alerts triggers */}
                        <td className="py-4.5 px-6 text-right">
                          <button
                            onClick={() => {
                              setActiveAlertSymbol(isAlertFormOpen ? null : stock.symbol);
                              setAlertTargetPrice(stock.price.toFixed(2));
                            }}
                            className={`inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                              isAlertFormOpen
                                ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                : 'bg-slate-900/40 text-slate-400 hover:text-emerald-400 border-slate-800 hover:border-emerald-500/20'
                            }`}
                          >
                            <Bell size={12} />
                            <span>{isAlertFormOpen ? 'Cancel' : 'Set Alert'}</span>
                          </button>
                        </td>

                        {/* Remove Action */}
                        <td className="py-4.5 px-6 text-center">
                          <button
                            onClick={() => toggleSubscription(stock.symbol)}
                            className="p-2 bg-slate-900/40 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/20 rounded-xl text-slate-400 hover:text-rose-400 transition"
                            title="Unsubscribe Feed"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>

                      </tr>

                      {/* Dropdown Alert Configuration Form */}
                      {isAlertFormOpen && (
                        <tr>
                          <td colSpan={6} className="bg-slate-900/30 px-6 py-4">
                            <form onSubmit={handleCreateAlert} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                              <div className="flex items-center space-x-3">
                                <span className="text-xs font-bold text-slate-300">Set Price Threshold for {stock.symbol}:</span>
                                
                                {/* Condition Switcher */}
                                <div className="flex bg-slate-900 rounded-lg border border-slate-800 p-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setAlertCondition('>=')}
                                    className={`px-2.5 py-1 text-xs font-bold rounded-md transition ${
                                      alertCondition === '>=' ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-500 hover:text-slate-300'
                                    }`}
                                  >
                                    &gt;=
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setAlertCondition('<=')}
                                    className={`px-2.5 py-1 text-xs font-bold rounded-md transition ${
                                      alertCondition === '<=' ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-500 hover:text-slate-300'
                                    }`}
                                  >
                                    &lt;=
                                  </button>
                                </div>
                                
                                {/* Price Input */}
                                <div className="relative">
                                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-500 text-xs font-mono font-bold">₹</span>
                                  <input
                                    type="number"
                                    step="0.01"
                                    placeholder="Target Price"
                                    value={alertTargetPrice}
                                    onChange={(e) => setAlertTargetPrice(e.target.value)}
                                    className="w-28 pl-6 pr-2 py-1 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-emerald-500/30"
                                  />
                                </div>
                              </div>

                              <div className="flex items-center space-x-2">
                                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                                  <HelpCircle size={10} />
                                  Active alerts are evaluated every second.
                                </span>
                                <button
                                  type="submit"
                                  className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-lg transition"
                                >
                                  Create Trigger
                                </button>
                              </div>
                            </form>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Watchlist;
