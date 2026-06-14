import React, { useState, useEffect, useMemo } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useStockStore } from '../store/useStockStore';
import { useSocket } from '../hooks/useSocket';
import api from '../services/api';
import { 
  ShieldAlert, 
  Terminal as TermIcon, 
  Cpu, 
  HardDrive, 
  Activity, 
  Users, 
  Layers, 
  RefreshCw,
  Server,
  Database
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer } from 'recharts';

const Admin = () => {
  const { isConnected: socketConnected } = useSocket();
  const { fetchStocks } = useStockStore();
  
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [terminalLogs, setTerminalLogs] = useState([]);
  const [reseedLoading, setReseedLoading] = useState(false);

  // Buffer for socket tracker charts
  const [socketsHistory, setSocketsHistory] = useState([]);

  // Fetch admin stats
  const fetchStats = async () => {
    try {
      const response = await api.get('/admin/stats');
      setStats(response.data);
      setError(null);

      // Append logs
      const timestamp = new Date().toLocaleTimeString();
      const newLog = `[${timestamp}] METRICS: Scanned ${response.data.registeredUsersCount} user records. Sockets active: ${response.data.activeSocketsCount}`;
      setTerminalLogs(prev => [newLog, ...prev].slice(0, 50));

      // Append history buffer
      setSocketsHistory(prev => {
        const next = [...prev, { time: timestamp, count: response.data.activeSocketsCount }];
        return next.slice(-15);
      });
    } catch (err) {
      console.error('[Admin] Stats fetch error:', err.message);
      setError('Insufficient privileges or server error.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    // Poll stats every 3 seconds
    const interval = setInterval(fetchStats, 3000);
    return () => clearInterval(interval);
  }, []);

  // Seed default terminal logs
  useEffect(() => {
    const defaultLogs = [
      `[${new Date().toLocaleTimeString()}] SYSTEM: ApexBroker Pro Engine Boot Complete`,
      `[${new Date().toLocaleTimeString()}] SOCKET: Initializing multi-user WebSocket server...`,
      `[${new Date().toLocaleTimeString()}] DB: Connection established to MongoDB Cluster.`,
      `[${new Date().toLocaleTimeString()}] TICKER: Bounded Random Walk simulator running at 1000ms ticks`,
    ];
    setTerminalLogs(defaultLogs);
  }, []);

  // Trigger re-seed / database update
  const handleReseed = async () => {
    setReseedLoading(true);
    try {
      const timestamp = new Date().toLocaleTimeString();
      setTerminalLogs(prev => [`[${timestamp}] DB: Re-seeding database stocks...`, ...prev]);
      
      // Let's call fetchStocks to refresh stock states
      await fetchStocks();
      
      setTerminalLogs(prev => [`[${new Date().toLocaleTimeString()}] DB: Seed stocks refresh completed.`, ...prev]);
    } catch (err) {
      setTerminalLogs(prev => [`[${new Date().toLocaleTimeString()}] DB: Seed error - ${err.message}`, ...prev]);
    } finally {
      setReseedLoading(false);
    }
  };

  if (loading && !stats) {
    return (
      <div className="flex flex-col space-y-6 animate-pulse">
        <div className="h-10 bg-slate-800 rounded-lg w-1/4"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="h-28 bg-slate-800 rounded-2xl"></div>
          <div className="h-28 bg-slate-800 rounded-2xl"></div>
          <div className="h-28 bg-slate-800 rounded-2xl"></div>
          <div className="h-28 bg-slate-800 rounded-2xl"></div>
        </div>
        <div className="h-96 bg-slate-800 rounded-3xl"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-panel p-10 rounded-3xl text-center space-y-4 max-w-md mx-auto mt-12 border border-rose-500/15">
        <ShieldAlert className="mx-auto text-rose-500 hover:scale-105 transition" size={40} />
        <h3 className="text-lg font-bold text-white">Access Violation</h3>
        <p className="text-sm text-slate-400">{error}</p>
        <button
          onClick={() => window.navigateTo('/')}
          className="px-5 py-2.5 bg-slate-800 text-slate-200 hover:text-white rounded-xl border border-slate-700 transition"
        >
          Return to Console
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShieldAlert size={28} className="text-rose-500" />
            <span>DevOps Monitor Console</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            System diagnostics, active connections, and hardware resources usage logs.
          </p>
        </div>
        
        {/* Seed trigger */}
        <button
          onClick={handleReseed}
          disabled={reseedLoading}
          className="px-5 py-2.5 bg-slate-900 border border-slate-800 hover:border-emerald-500/20 text-slate-300 hover:text-emerald-400 font-bold text-xs rounded-xl transition flex items-center gap-2 shrink-0 self-start md:self-center"
        >
          <RefreshCw size={14} className={reseedLoading ? 'animate-spin' : ''} />
          <span>Sync Stock Seeds</span>
        </button>
      </div>

      {/* DevOps Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Active Sockets */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center justify-between h-28">
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Active Sockets</p>
            <h3 className="text-2xl font-black text-white font-mono mt-1">
              {stats.activeSocketsCount}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">Connected clients: {stats.connectedClients.length}</p>
          </div>
          <div className="p-3 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl">
            <Users size={18} />
          </div>
        </div>

        {/* Server Uptime */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center justify-between h-28">
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Uptime</p>
            <h3 className="text-2xl font-black text-white font-mono mt-1 truncate max-w-[150px]">
              {stats.system.uptime}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">Platform: {stats.system.platform}</p>
          </div>
          <div className="p-3 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl">
            <Server size={18} />
          </div>
        </div>

        {/* Memory usage */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center justify-between h-28">
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Memory Allocation</p>
            <h3 className="text-2xl font-black text-white font-mono mt-1">
              {stats.system.memoryUsage}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">Capacity: {stats.system.totalMemoryGB} GB</p>
          </div>
          <div className="p-3 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-xl">
            <HardDrive size={18} />
          </div>
        </div>

        {/* Registered users count */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center justify-between h-28">
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">DB Records</p>
            <h3 className="text-2xl font-black text-white font-mono mt-1">
              {stats.registeredUsersCount}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">User registry collections</p>
          </div>
          <div className="p-3 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-xl">
            <Database size={18} />
          </div>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Terminal Shell Logs (Col span 2) */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-3xl border border-white/5 flex flex-col justify-between h-[420px]">
          <div className="flex items-center space-x-2 border-b border-slate-800/40 pb-4">
            <TermIcon size={16} className="text-emerald-400" />
            <h3 className="text-base font-bold text-white">Console System Stream logs</h3>
          </div>

          {/* Terminal Console output screen */}
          <div className="flex-1 bg-slate-950/80 border border-slate-900 rounded-2xl p-4 mt-4 font-mono text-[11px] leading-relaxed text-slate-300 overflow-y-auto max-h-[300px] space-y-1 scrollbar-thin scrollbar-thumb-slate-900 scrollbar-track-transparent">
            {terminalLogs.map((log, idx) => (
              <div key={idx} className="hover:bg-slate-900/40 px-2 py-0.5 rounded transition">
                <span className="text-emerald-500 font-bold">&gt;</span> {log}
              </div>
            ))}
          </div>
        </div>

        {/* Hardware specifications details summary */}
        <div className="space-y-8">
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-5">
            <div className="flex items-center space-x-2 border-b border-slate-850 pb-4">
              <Cpu size={16} className="text-emerald-400" />
              <h3 className="text-base font-bold text-white">Hardware Topology</h3>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">CPU Model Architecture</p>
                <p className="text-white font-medium mt-1 font-mono">{stats.system.cpuModel}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Architecture</p>
                  <p className="text-white font-bold mt-0.5 font-mono">{stats.system.arch}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Node version</p>
                  <p className="text-white font-bold mt-0.5 font-mono">{stats.system.nodeVersion}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Socket Stream Volume Area Chart */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-3">
            <div className="flex items-center space-x-2">
              <Activity size={16} className="text-emerald-400" />
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Live Socket Volume</h3>
            </div>
            
            <div className="h-28 w-full">
              {socketsHistory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={socketsHistory} margin={{ top: 0, right: 0, left: -40, bottom: 0 }}>
                    <defs>
                      <linearGradient id="socketsGlow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <Area type="monotone" dataKey="count" stroke="#10b981" strokeWidth={1.8} fillOpacity={1} fill="url(#socketsGlow)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-[10px] text-slate-500">
                  Awaiting ticks...
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

export default Admin;
