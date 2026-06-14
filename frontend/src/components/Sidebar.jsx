import React, { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useSocket } from '../hooks/useSocket';
import { 
  LayoutDashboard, 
  TrendingUp, 
  Star, 
  Briefcase, 
  Bell, 
  Clock, 
  User, 
  ShieldAlert, 
  LogOut, 
  Radio,
  ChevronLeft,
  ChevronRight,
  TrendingDown
} from 'lucide-react';
import { formatINR } from '../utils/currency';
import LiveMarketSection from './LiveMarketSection';
import MarketStatusWidget from './MarketStatusWidget';

const Sidebar = ({ currentPath }) => {
  const { user, logout } = useAuthStore();
  const { isConnected: socketConnected } = useSocket();
  const [collapsed, setCollapsed] = useState(false);

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Markets', path: '/markets', icon: TrendingUp },
    { name: 'Watchlist', path: '/watchlist', icon: Star },
    { name: 'Portfolio', path: '/portfolio', icon: Briefcase },
    { name: 'Alerts Center', path: '/alerts', icon: Bell, badge: user?.alerts?.filter(a => a.isActive).length || 0 },
    { name: 'Activity', path: '/activity', icon: Clock },
    { name: 'Profile & Settings', path: '/profile', icon: User },
    { name: 'Admin Console', path: '/admin', icon: ShieldAlert },
  ];

  return (
    <aside className={`glass-panel min-h-screen border-r border-slate-800/60 flex flex-col justify-between transition-all duration-300 relative z-30 ${collapsed ? 'w-20' : 'w-64'}`}>
      
      {/* Top Header */}
      <div>
        <div className="p-6 flex items-center justify-between border-b border-slate-800/40">
          {!collapsed ? (
            <div className="flex items-center space-x-2.5">
              <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/30 text-emerald-400">
                <TrendingUp size={20} />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight text-white font-sans">
                  APEX<span className="text-emerald-400 font-extrabold">BROKER</span>
                </span>
                <span className="ml-1 text-[9px] px-1 py-0.2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-md">PRO</span>
              </div>
            </div>
          ) : (
            <div className="mx-auto p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/30 text-emerald-400">
              <TrendingUp size={20} />
            </div>
          )}
          
          {/* Collapse Toggle Arrow */}
          <button 
            onClick={() => setCollapsed(!collapsed)}
            className="absolute -right-3 top-7 p-1 bg-darkCard border border-slate-700/80 rounded-full hover:text-emerald-400 text-slate-400 hover:border-emerald-500/40 transition-all shadow-md z-40"
          >
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="p-4 space-y-1.5">
          {navItems.map((item) => {
            const isActive = currentPath === item.path || (item.path !== '/' && currentPath.startsWith(item.path));
            const Icon = item.icon;
            
            return (
              <button
                key={item.name}
                onClick={() => window.navigateTo(item.path)}
                className={`w-full flex items-center space-x-3.5 px-4 py-3 rounded-xl transition duration-200 text-sm font-semibold relative ${
                  isActive 
                    ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500' 
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-emerald-400' : 'text-slate-400'} />
                
                {!collapsed && <span className="truncate">{item.name}</span>}

                {/* Badge Indicator */}
                {item.badge > 0 && !collapsed && (
                  <span className="absolute right-4 px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                    {item.badge}
                  </span>
                )}
                {item.badge > 0 && collapsed && (
                  <span className="absolute right-2 top-2 w-2 h-2 rounded-full bg-rose-500"></span>
                )}
              </button>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="px-4 pb-4 space-y-4">
            <LiveMarketSection />
            <MarketStatusWidget />
          </div>
        )}
      </div>

      {/* Footer Info Area */}
      <div className="p-4 border-t border-slate-800/40 space-y-4">
        {/* Socket Status */}
        <div className={`flex items-center rounded-xl p-3 bg-slate-900/40 border border-slate-800/50 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <div className="flex items-center space-x-2.5">
            <Radio 
              size={14} 
              className={`live-indicator ${socketConnected ? 'text-emerald-400' : 'text-rose-400'}`} 
            />
            {!collapsed && (
              <span className="text-[11px] font-semibold text-slate-400">
                {socketConnected ? 'Live Connection' : 'Syncing Stream...'}
              </span>
            )}
          </div>
          {!collapsed && (
            <span className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
          )}
        </div>

        {/* User Card */}
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} text-slate-300`}>
          {!collapsed && (
            <div className="flex items-center space-x-2.5 max-w-[70%]">
              <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700/60 flex items-center justify-center text-sm font-bold text-slate-300 shrink-0 uppercase">
                {user?.email?.charAt(0) || 'U'}
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-white truncate">{user?.email}</p>
                <p className="text-[10px] text-emerald-400/90 font-medium font-mono">{formatINR(user?.cash)}</p>
              </div>
            </div>
          )}

          <button
            onClick={logout}
            title="Sign Out"
            className="p-2 bg-slate-800 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 border border-slate-700/40 hover:border-rose-500/20 rounded-xl transition"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

    </aside>
  );
};

export default Sidebar;


