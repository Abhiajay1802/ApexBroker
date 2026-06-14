import React, { useState, useMemo } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useSocket } from '../hooks/useSocket';
import { 
  Clock, 
  DollarSign, 
  BellRing, 
  KeyRound, 
  Settings, 
  SlidersHorizontal,
  ChevronDown
} from 'lucide-react';

const TYPE_CONFIGS = {
  TRADE: {
    label: 'Market Trade',
    colorClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    icon: DollarSign,
  },
  ALERT: {
    label: 'Price Alert',
    colorClass: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    icon: BellRing,
  },
  AUTH: {
    label: 'Auth Session',
    colorClass: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    icon: KeyRound,
  },
  SYSTEM: {
    label: 'System Event',
    colorClass: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    icon: Settings,
  }
};

const Activity = () => {
  const { isConnected: socketConnected } = useSocket();
  const user = useAuthStore((state) => state.user);

  const [typeFilter, setTypeFilter] = useState('ALL');

  const filteredActivities = useMemo(() => {
    if (!user || !user.activities) return [];
    
    // Sort chronologically descending
    const sorted = [...user.activities].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    if (typeFilter === 'ALL') return sorted;
    return sorted.filter(act => act.type === typeFilter);
  }, [user, typeFilter]);

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Audit Operations Log</h1>
          <p className="text-sm text-slate-400 mt-1">
            Secure ledger recording all trading actions, trigger alerts, and user sessions.
          </p>
        </div>
      </div>

      {/* Filter Options */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
        <div className="flex items-center space-x-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
          <SlidersHorizontal size={14} className="text-emerald-400" />
          <span>Filter Action Types:</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {['ALL', 'TRADE', 'ALERT', 'AUTH', 'SYSTEM'].map((type) => (
            <button
              key={type}
              onClick={() => setTypeFilter(type)}
              className={`px-4 py-2 text-xs font-bold rounded-xl border transition ${
                typeFilter === type
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-slate-900/20 text-slate-400 border-slate-800/60 hover:text-slate-200'
              }`}
            >
              {type === 'ALL' ? 'Show All Operations' : TYPE_CONFIGS[type]?.label || type}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline List */}
      {filteredActivities.length === 0 ? (
        <div className="glass-panel p-16 rounded-3xl text-center space-y-4 border border-white/5">
          <div className="w-14 h-14 bg-slate-850 rounded-2xl border border-slate-800 flex items-center justify-center mx-auto text-slate-500">
            <Clock size={24} />
          </div>
          <h3 className="text-lg font-bold text-white">No operations recorded</h3>
          <p className="text-sm text-slate-400 max-w-sm mx-auto">
            There are no logs matching the selected filter query or no actions have occurred yet.
          </p>
        </div>
      ) : (
        <div className="glass-panel p-6 md:p-8 rounded-3xl border border-white/5 relative">
          
          {/* Vertical axis line */}
          <div className="absolute left-10 md:left-12 top-10 bottom-10 w-0.5 bg-slate-800/60"></div>
          
          <div className="space-y-8 relative">
            {filteredActivities.map((act) => {
              const cfg = TYPE_CONFIGS[act.type] || {
                label: act.type,
                colorClass: 'bg-slate-800 text-slate-400 border-slate-700',
                icon: Settings
              };
              const Icon = cfg.icon;
              const date = new Date(act.timestamp);

              return (
                <div key={act._id || act.timestamp} className="flex gap-6 items-start relative group">
                  
                  {/* Icon Node */}
                  <div className={`w-9 h-9 md:w-10 md:h-10 rounded-2xl border flex items-center justify-center shrink-0 shadow-xl transition duration-300 relative z-10 ${cfg.colorClass}`}>
                    <Icon size={16} />
                  </div>

                  {/* Log description */}
                  <div className="flex-1 min-w-0 pt-0.5 md:pt-1">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-1.5 mb-1">
                      <span className="text-xs font-black uppercase tracking-wider text-white">
                        {cfg.label}
                      </span>
                      <span className="text-[10px] text-slate-500 font-semibold font-mono flex items-center gap-1">
                        <Clock size={10} />
                        {date.toLocaleDateString()} {date.toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-350 leading-relaxed font-sans font-medium">
                      {act.description}
                    </p>
                  </div>

                </div>
              );
            })}
          </div>

        </div>
      )}
    </div>
  );
};

export default Activity;
