import React from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { TrendingUp, LogOut, Radio, User } from 'lucide-react';

const Navbar = ({ socketConnected }) => {
  const { user, logout } = useAuthStore();

  return (
    <nav className="glass-panel sticky top-0 z-50 border-b border-white/5 px-6 py-4 mb-8">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        {/* Brand Header */}
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/30 text-emerald-400">
            <TrendingUp size={24} />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-white font-sans">
              APEX<span className="text-emerald-400 font-extrabold">BROKER</span>
            </span>
            <span className="hidden sm:inline-block ml-2 px-2 py-0.5 text-[10px] uppercase font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-md">
              PRO
            </span>
          </div>
        </div>

        {/* Action Panel */}
        <div className="flex items-center space-x-4 md:space-x-6">
          {/* Socket.IO Connection State */}
          <div className="flex items-center space-x-2 px-3 py-1.5 bg-slate-800/40 border border-slate-700/30 rounded-full">
            <Radio 
              size={14} 
              className={`live-indicator ${
                socketConnected ? 'text-emerald-400' : 'text-rose-400'
              }`} 
            />
            <span className="text-xs font-semibold text-slate-300 hidden sm:inline-block">
              {socketConnected ? 'Real-Time Connected' : 'Connecting Stream...'}
            </span>
          </div>

          {/* User Email & Profile */}
          <div className="flex items-center space-x-2 text-slate-300">
            <div className="p-1.5 bg-slate-800 rounded-lg border border-slate-700/40">
              <User size={16} />
            </div>
            <span className="text-sm font-medium hidden md:inline-block">
              {user?.email}
            </span>
          </div>

          {/* Logout Button */}
          <button
            onClick={logout}
            className="flex items-center space-x-2 px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700/80 border border-slate-700/50 rounded-xl transition duration-200"
          >
            <LogOut size={16} />
            <span className="hidden sm:inline-block">Logout</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
