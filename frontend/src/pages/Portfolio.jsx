import React, { useMemo } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useStockStore } from '../store/useStockStore';
import { useSocket } from '../hooks/useSocket';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Briefcase, 
  PieChart as PieIcon, 
  AreaChart as AreaIcon,
  HelpCircle,
  FolderOpen
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, AreaChart, Area, XAxis, YAxis, Legend } from 'recharts';
import { formatINR, formatINRCompact, INITIAL_VIRTUAL_CASH } from '../utils/currency';

const STOCK_SECTORS = {
  GOOG: 'Technology',
  TSLA: 'Automotive',
  AMZN: 'E-Commerce',
  META: 'Social Media',
  NVDA: 'Semiconductors'
};

const Portfolio = () => {
  const { isConnected: socketConnected } = useSocket();
  const user = useAuthStore((state) => state.user);
  const { stocks, setSelectedSymbol } = useStockStore();

  // Compute Cost Basis and Holdings statistics
  const portfolioData = useMemo(() => {
    if (!user || !stocks || stocks.length === 0) {
      return { totalHoldingsValue: 0, netLiquidity: 0, holdingsList: [], sectorWeight: {} };
    }

    const holdings = user.holdings || {};
    const trades = user.trades || [];
    
    // Chronologically sort trades to compute cost basis
    const sortedTrades = [...trades].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    // Calculate cost basis for each symbol
    const costBasisMap = {}; // symbol -> { avgPrice, qty }
    
    sortedTrades.forEach((trade) => {
      const sym = trade.symbol;
      if (!costBasisMap[sym]) {
        costBasisMap[sym] = { avgPrice: 0, qty: 0 };
      }

      const current = costBasisMap[sym];
      if (trade.type === 'BUY') {
        const newQty = current.qty + trade.quantity;
        if (newQty > 0) {
          const totalCost = (current.avgPrice * current.qty) + (trade.price * trade.quantity);
          current.avgPrice = parseFloat((totalCost / newQty).toFixed(2));
          current.qty = newQty;
        }
      } else if (trade.type === 'SELL') {
        current.qty = Math.max(0, current.qty - trade.quantity);
        if (current.qty === 0) {
          current.avgPrice = 0;
        }
      }
    });

    let totalHoldingsValue = 0;
    let totalInitialCost = 0;
    const holdingsList = [];
    const sectorWeight = {};

    Object.keys(holdings).forEach((symbol) => {
      const qty = holdings[symbol] || 0;
      if (qty > 0) {
        const stockInfo = stocks.find((s) => s.symbol === symbol);
        const currentPrice = stockInfo ? stockInfo.price : 0;
        
        // Retrieve calculated cost basis, fallback to current price if none found
        const costBasisInfo = costBasisMap[symbol];
        const avgBuyPrice = costBasisInfo && costBasisInfo.avgPrice > 0 ? costBasisInfo.avgPrice : currentPrice;
        
        const value = qty * currentPrice;
        const costValue = qty * avgBuyPrice;
        
        totalHoldingsValue += value;
        totalInitialCost += costValue;

        const gainLoss = value - costValue;
        const gainLossPercent = costValue > 0 ? (gainLoss / costValue) * 100 : 0;

        const sector = STOCK_SECTORS[symbol] || 'General';
        sectorWeight[sector] = (sectorWeight[sector] || 0) + value;

        holdingsList.push({
          symbol,
          name: stockInfo ? stockInfo.name : 'Securities Index',
          qty,
          avgBuyPrice,
          currentPrice,
          value,
          costValue,
          gainLoss,
          gainLossPercent,
          sector
        });
      }
    });

    const netLiquidity = user.cash + totalHoldingsValue;
    const totalGains = totalHoldingsValue - totalInitialCost;
    const totalGainsPercent = totalInitialCost > 0 ? (totalGains / totalInitialCost) * 100 : 0;

    return {
      totalHoldingsValue,
      netLiquidity,
      totalGains,
      totalGainsPercent,
      holdingsList,
      sectorWeight
    };
  }, [user, stocks]);

  // Allocation data for charts
  const { pieData, sectorPieData } = useMemo(() => {
    if (!user) return { pieData: [], sectorPieData: [] };

    // 1. Asset allocation
    const assets = [
      { name: 'Cash buying power', value: user.cash, color: '#3b82f6' }
    ];
    const colors = {
      GOOG: '#ea4335',
      TSLA: '#cc0000',
      AMZN: '#ff9900',
      META: '#0668e1',
      NVDA: '#76b900'
    };
    portfolioData.holdingsList.forEach(h => {
      assets.push({
        name: h.symbol,
        value: h.value,
        color: colors[h.symbol] || '#10b981'
      });
    });

    // 2. Sector weights
    const sectorColors = {
      Technology: '#ea4335',
      Automotive: '#cc0000',
      'E-Commerce': '#ff9900',
      'Social Media': '#0668e1',
      Semiconductors: '#76b900'
    };
    const sectors = Object.keys(portfolioData.sectorWeight).map(sec => ({
      name: sec,
      value: portfolioData.sectorWeight[sec],
      color: sectorColors[sec] || '#94a3b8'
    }));

    if (user.cash > 0) {
      sectors.push({
        name: 'Liquid cash',
        value: user.cash,
        color: '#3b82f6'
      });
    }

    return { pieData: assets, sectorPieData: sectors };
  }, [user, portfolioData]);

  // Performance simulation graph over days
  const performanceTrend = useMemo(() => {
    const dataPoints = [];
    const val = portfolioData.netLiquidity || INITIAL_VIRTUAL_CASH;
    const steps = 15;
    for (let i = 0; i <= steps; i++) {
      const fraction = i / steps;
      const ripple = (Math.sin(fraction * Math.PI * 3) * 124500) * (i > 0 && i < steps ? 1 : 0);
      const trend = INITIAL_VIRTUAL_CASH + (val - INITIAL_VIRTUAL_CASH) * fraction + ripple;
      dataPoints.push({
        day: `Day ${i}`,
        equity: parseFloat(trend.toFixed(2))
      });
    }
    return dataPoints;
  }, [portfolioData.netLiquidity]);

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Investment Portfolio</h1>
          <p className="text-sm text-slate-400 mt-1">
            Analyze your simulated holdings, weighted sectors, and cost allocations.
          </p>
        </div>
      </div>

      {/* Grid Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Net Liquidity */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 relative overflow-hidden flex flex-col justify-between h-32">
          <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-500/5 rounded-full blur-xl"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Equity</p>
              <h3 className="text-2xl font-black text-white font-mono mt-1">
                {formatINR(portfolioData.netLiquidity)}
              </h3>
            </div>
            <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
              <Briefcase size={16} />
            </div>
          </div>
          <div className="text-xs text-slate-500">
            Cash power + Holdings values
          </div>
        </div>

        {/* Invested Value */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 relative overflow-hidden flex flex-col justify-between h-32">
          <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-500/5 rounded-full blur-xl"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Market Value</p>
              <h3 className="text-2xl font-black text-white font-mono mt-1">
                {formatINR(portfolioData.totalHoldingsValue)}
              </h3>
            </div>
            <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-400 border border-indigo-500/20">
              <FolderOpen size={16} />
            </div>
          </div>
          <div className="text-xs text-slate-500 flex justify-between">
            <span>Liquid cash:</span>
            <span className="font-mono text-slate-300 font-semibold">{formatINR(user?.cash)}</span>
          </div>
        </div>

        {/* Unrealized return */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 relative overflow-hidden flex flex-col justify-between h-32">
          <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-500/5 rounded-full blur-xl"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Unrealized returns</p>
              <h3 className={`text-2xl font-black font-mono mt-1 ${portfolioData.totalGains >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {portfolioData.totalGains >= 0 ? '+' : ''}{formatINR(portfolioData.totalGains)}
              </h3>
            </div>
            <div className={`p-2 rounded-xl border ${portfolioData.totalGains >= 0 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
              {portfolioData.totalGains >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            </div>
          </div>
          <div className="text-xs">
            <span className={`font-bold font-mono ${portfolioData.totalGains >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {portfolioData.totalGains >= 0 ? '+' : ''}{portfolioData.totalGainsPercent.toFixed(2)}%
            </span>
            <span className="text-slate-500 ml-1">Total Return</span>
          </div>
        </div>

      </div>

      {portfolioData.holdingsList.length === 0 ? (
        <div className="glass-panel p-16 rounded-3xl text-center space-y-4 border border-white/5">
          <FolderOpen className="mx-auto text-slate-500" size={36} />
          <h3 className="text-lg font-bold text-white">No active holdings</h3>
          <p className="text-sm text-slate-400 max-w-sm mx-auto">
            You do not own any assets in your portfolio. Open a stock from the Markets directory and submit a Buy order.
          </p>
          <button
            onClick={() => window.navigateTo('/markets')}
            className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl transition"
          >
            Browse Listings
          </button>
        </div>
      ) : (
        <>
          {/* Main Visualizations Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Equity Curve (Col span 2) */}
            <div className="lg:col-span-2 glass-panel p-6 rounded-3xl border border-white/5">
              <div className="flex items-center space-x-2 mb-6">
                <AreaIcon size={16} className="text-emerald-400" />
                <h3 className="text-base font-bold text-white">Holdings Growth History</h3>
              </div>

              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={performanceTrend} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="netLiquidityGlow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="day" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} domain={['auto', 'auto']} tickFormatter={formatINRCompact} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#151c2c', borderColor: '#222f47', borderRadius: '12px' }}
                      itemStyle={{ color: '#ffffff', fontSize: '12px', fontFamily: 'monospace' }}
                      formatter={(val) => [formatINR(val), 'Portfolio value']}
                    />
                    <Area type="monotone" dataKey="equity" stroke="#10b981" strokeWidth={2.2} fillOpacity={1} fill="url(#netLiquidityGlow)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Asset Diversification weights */}
            <div className="glass-panel p-6 rounded-3xl border border-white/5 flex flex-col justify-between h-[310px]">
              <div className="flex items-center space-x-2">
                <PieIcon size={16} className="text-emerald-400" />
                <h3 className="text-base font-bold text-white">Asset Mix</h3>
              </div>

              <div className="h-40 w-full relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#151c2c', borderColor: '#222f47', borderRadius: '12px' }}
                      formatter={(val) => [formatINR(val), 'Asset Value']}
                    />
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={62}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Invested</span>
                  <span className="text-base font-black text-white font-mono">{formatINRCompact(portfolioData.totalHoldingsValue)}</span>
                </div>
              </div>

              {/* Legends list */}
              <div className="grid grid-cols-2 gap-1.5 max-h-[70px] overflow-y-auto pr-1">
                {pieData.map((entry) => {
                  const percent = ((entry.value / portfolioData.netLiquidity) * 100) || 0;
                  return (
                    <div key={entry.name} className="flex items-center space-x-2 text-[11px]">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }}></span>
                      <span className="text-slate-400 truncate max-w-[65px] font-mono font-bold">{entry.name}</span>
                      <span className="text-white font-mono font-semibold">{percent.toFixed(0)}%</span>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Holdings detailed list table */}
          <div className="glass-panel rounded-3xl border border-white/5 overflow-hidden">
            <div className="p-6 border-b border-slate-800/80">
              <h3 className="text-base font-bold text-white">Holdings Detail Ledger</h3>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800/80 text-[10px] uppercase font-extrabold text-slate-500 tracking-wider">
                    <th className="py-4 px-6">Securities Ticker</th>
                    <th className="py-4 px-6 text-right">Qty</th>
                    <th className="py-4 px-6 text-right">Avg Cost Price</th>
                    <th className="py-4 px-6 text-right">Market Price</th>
                    <th className="py-4 px-6 text-right">Current Value</th>
                    <th className="py-4 px-6 text-right">Unrealized Returns</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans text-xs">
                  {portfolioData.holdingsList.map((hold) => {
                    const isHoldPositive = hold.gainLoss >= 0;
                    return (
                      <tr key={hold.symbol} className="hover:bg-slate-800/15 transition group">
                        
                        {/* Ticker Name */}
                        <td className="py-4 px-6">
                          <div 
                            onClick={() => {
                              setSelectedSymbol(hold.symbol);
                              window.navigateTo(`/stock/${hold.symbol}`);
                            }}
                            className="flex items-center space-x-3 cursor-pointer"
                          >
                            <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-850 flex items-center justify-center font-bold text-slate-300 font-mono shadow-inner group-hover:text-emerald-400 transition">
                              {hold.symbol}
                            </div>
                            <div>
                              <h4 className="font-extrabold text-white">{hold.name}</h4>
                              <p className="text-[9px] text-slate-500 uppercase font-bold">{hold.sector}</p>
                            </div>
                          </div>
                        </td>

                        {/* Owned quantity */}
                        <td className="py-4 px-6 text-right font-mono font-bold text-slate-200">
                          {hold.qty}
                        </td>

                        {/* Average buy cost price */}
                        <td className="py-4 px-6 text-right font-mono text-slate-300">
                          {formatINR(hold.avgBuyPrice)}
                        </td>

                        {/* Current market price */}
                        <td className="py-4 px-6 text-right font-mono text-white font-semibold">
                          {formatINR(hold.currentPrice)}
                        </td>

                        {/* Current position market value */}
                        <td className="py-4 px-6 text-right font-mono text-white font-bold">
                          {formatINR(hold.value)}
                        </td>

                        {/* Position gain/loss */}
                        <td className="py-4 px-6 text-right">
                          <div className="flex flex-col items-end">
                            <span className={`font-mono font-bold ${isHoldPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {isHoldPositive ? '+' : ''}{formatINR(hold.gainLoss)}
                            </span>
                            <span className={`text-[10px] font-mono font-bold ${isHoldPositive ? 'text-emerald-400/80' : 'text-rose-400/80'}`}>
                              {isHoldPositive ? '+' : ''}{hold.gainLossPercent.toFixed(2)}%
                            </span>
                          </div>
                        </td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Portfolio;
