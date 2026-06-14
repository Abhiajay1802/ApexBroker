import React, { useState, useMemo } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useStockStore } from '../store/useStockStore';
import { useSocket } from '../hooks/useSocket';
import { Bell, Trash2, ShieldAlert, CheckCircle, Clock, Plus, HelpCircle } from 'lucide-react';
import { formatINR } from '../utils/currency';

const AlertsCenter = () => {
  const { isConnected: socketConnected } = useSocket();
  const user = useAuthStore((state) => state.user);
  const { stocks, createAlert, deleteAlert } = useStockStore();

  const [symbol, setSymbol] = useState('TSLA');
  const [targetPrice, setTargetPrice] = useState('');
  const [condition, setCondition] = useState('>=');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null); // { success: boolean, text: string }

  // Segregate alerts
  const { activeAlerts, triggeredAlerts } = useMemo(() => {
    if (!user || !user.alerts) return { activeAlerts: [], triggeredAlerts: [] };
    
    // Sort chronologically descending
    const sorted = [...user.alerts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return {
      activeAlerts: sorted.filter(a => a.isActive),
      triggeredAlerts: sorted.filter(a => a.isTriggered)
    };
  }, [user]);

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    if (!targetPrice) return;
    
    const price = parseFloat(targetPrice);
    if (isNaN(price) || price <= 0) {
      setMessage({ success: false, text: 'Please enter a valid positive target price.' });
      return;
    }

    setLoading(true);
    setMessage(null);

    const res = await createAlert(symbol, price, condition);
    setLoading(false);

    if (res.success) {
      setMessage({ success: true, text: `Successfully created alert: trigger when ${symbol} is ${condition} ${formatINR(price)}` });
      setTargetPrice('');
    } else {
      setMessage({ success: false, text: res.message });
    }

    setTimeout(() => setMessage(null), 4000);
  };

  const handleDeleteAlert = async (id) => {
    const res = await deleteAlert(id);
    if (!res.success) {
      alert(res.message);
    }
  };

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Alerts Desk</h1>
          <p className="text-sm text-slate-400 mt-1">
            Configure automated price thresholds to trigger real-time desktop socket notifications.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Create Alert Ticket Form (1/3 Width) */}
        <div>
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white">Create Price Trigger</h3>
              <p className="text-xs text-slate-400 mt-0.5">Define automated price target check rules</p>
            </div>

            <form onSubmit={handleCreateAlert} className="space-y-4">
              {/* Select stock symbol */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Select Stock Symbol</label>
                <select
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-white font-mono text-sm focus:outline-none focus:border-slate-700"
                >
                  {stocks.map(s => (
                    <option key={s.symbol} value={s.symbol}>
                      {s.symbol} ({s.name}) — Last: {formatINR(s.price)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Select condition */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Evaluation Condition</label>
                <div className="flex p-0.5 bg-slate-900 border border-slate-800 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setCondition('>=')}
                    className={`flex-1 py-2.5 text-xs font-black rounded-xl transition ${
                      condition === '>='
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Greater / Equal (&gt;=)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCondition('<=')}
                    className={`flex-1 py-2.5 text-xs font-black rounded-xl transition ${
                      condition === '<='
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Less / Equal (&lt;=)
                  </button>
                </div>
              </div>

              {/* Price threshold input */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Target Trigger Price</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 font-mono font-bold">₹</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    value={targetPrice}
                    onChange={(e) => setTargetPrice(e.target.value)}
                    className="w-full pl-8 pr-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-white font-mono text-sm focus:outline-none focus:border-slate-700"
                  />
                </div>
              </div>

              {/* Response message banner */}
              {message && (
                <div className={`p-3 rounded-xl border flex gap-2 items-start text-xs ${
                  message.success 
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                    : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                }`}>
                  {message.success ? <CheckCircle size={14} className="shrink-0 mt-0.5" /> : <ShieldAlert size={14} className="shrink-0 mt-0.5" />}
                  <span>{message.text}</span>
                </div>
              )}

              {/* Trigger Submit */}
              <button
                type="submit"
                disabled={loading || !targetPrice}
                className={`w-full py-3 px-4 flex items-center justify-center font-bold text-sm rounded-xl transition ${
                  loading || !targetPrice
                    ? 'bg-slate-800 text-slate-500 border border-slate-750 cursor-not-allowed'
                    : 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 shadow-lg shadow-emerald-500/10'
                }`}
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-slate-950/20 border-t-slate-950 rounded-full animate-spin"></div>
                ) : (
                  <span className="flex items-center space-x-1.5">
                    <Plus size={16} />
                    <span>Create Alert Rule</span>
                  </span>
                )}
              </button>

              <div className="text-[10px] text-slate-500 leading-relaxed flex items-start gap-1">
                <HelpCircle size={10} className="shrink-0 mt-0.5" />
                <span>Price targets are checked dynamically on every tick loop in the backend. When conditions are met, socket pushes are dispatched instantly.</span>
              </div>
            </form>
          </div>
        </div>

        {/* Active Alerts & History Panels (2/3 Width) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Active Alerts List */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-white">Active Alerts Checklist</h3>
              <p className="text-xs text-slate-400 mt-0.5">Threshold checks currently running in backend ticks</p>
            </div>

            {activeAlerts.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/10 border border-dashed border-slate-800 rounded-2xl">
                <Bell className="mx-auto text-slate-500 mb-2" size={24} />
                <p className="text-xs text-slate-400">No active alerts running. Create a rule on the left.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/50 max-h-[260px] overflow-y-auto pr-1">
                {activeAlerts.map((alert) => (
                  <div key={alert._id} className="py-3.5 flex items-center justify-between">
                    <div className="flex items-center space-x-3.5">
                      <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center font-bold text-sm text-slate-300 font-mono">
                        {alert.symbol}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-bold text-white font-mono">{alert.symbol} Price</span>
                          <span className={`text-[10px] px-1.5 py-0.2 rounded font-black font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20`}>
                            {alert.condition}
                          </span>
                          <span className="text-sm font-bold text-slate-300 font-mono">{formatINR(alert.targetPrice)}</span>
                        </div>
                        <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock size={10} />
                          <span>Created {new Date(alert.createdAt).toLocaleString()}</span>
                        </p>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => handleDeleteAlert(alert._id)}
                      className="p-2 bg-slate-900/40 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/20 rounded-xl text-slate-400 hover:text-rose-400 transition"
                      title="Delete Alert Rule"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Triggered Alerts History Logs */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-white">Triggered Notifications Logs</h3>
              <p className="text-xs text-slate-400 mt-0.5">Historical price rules that crossed limits</p>
            </div>

            {triggeredAlerts.length === 0 ? (
              <div className="text-center py-8 bg-slate-900/10 border border-dashed border-slate-800 rounded-2xl">
                <p className="text-xs text-slate-500">No triggered alerts history logs available.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/50 max-h-[220px] overflow-y-auto pr-1">
                {triggeredAlerts.map((alert) => (
                  <div key={alert._id} className="py-3 flex items-center justify-between text-xs text-slate-400">
                    <div className="flex items-center space-x-3">
                      <span className="w-2 h-2 rounded-full bg-slate-700"></span>
                      <p>
                        <strong className="text-slate-200 font-mono">{alert.symbol}</strong> target condition{' '}
                        <span className="font-mono text-slate-300">{alert.condition} {formatINR(alert.targetPrice)}</span> reached.
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-500 font-semibold font-mono">
                      {new Date(alert.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
};

export default AlertsCenter;
