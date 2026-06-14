import React, { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useStockStore } from '../store/useStockStore';
import { useSocket } from '../hooks/useSocket';
import { 
  User, 
  Trash2, 
  ShieldAlert, 
  Bell, 
  Volume2, 
  Key, 
  Copy, 
  Check, 
  RefreshCw,
  Info
} from 'lucide-react';
import { formatINR, INITIAL_VIRTUAL_CASH } from '../utils/currency';

const ProfileSettings = () => {
  const { isConnected: socketConnected } = useSocket();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const { resetAccount } = useStockStore();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  // Preference switches
  const [soundPref, setSoundPref] = useState(true);
  const [pushPref, setPushPref] = useState(Notification.permission === 'granted');
  const [auditPref, setAuditPref] = useState(true);

  const handleReset = async () => {
    setResetting(true);
    // Add brief artificial delay to make reset feel thorough and professional
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const success = await resetAccount();
    setResetting(false);
    setConfirmResetOpen(false);
    
    if (success) {
      alert(`Virtual portfolio successfully reset to ${formatINR(INITIAL_VIRTUAL_CASH)} and database indexes cleared.`);
    }
  };

  const handleCopyToken = () => {
    if (!token) return;
    navigator.clipboard.writeText(token);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setPushPref(permission === 'granted');
    }
  };

  return (
    <div className="space-y-8 relative">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Console Settings</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your virtual trading profile, alerts notifications, and session authentication.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Profile Card (1/3 Width) */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-3xl border border-white/5 text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl"></div>
            
            {/* Big avatar bubble */}
            <div className="w-20 h-20 rounded-3xl bg-slate-900 border-2 border-slate-800 flex items-center justify-center text-3xl font-black text-emerald-400 mx-auto shadow-inner uppercase">
              {user?.email?.charAt(0)}
            </div>

            <div className="mt-4">
              <h3 className="text-lg font-bold text-white truncate">{user?.email}</h3>
              <div className="flex items-center justify-center space-x-1.5 mt-1.5">
                <span className="text-[10px] uppercase font-extrabold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                  Simulated Portfolio Account
                </span>
              </div>
            </div>

            {/* Profile Metrics Ledger */}
            <div className="grid grid-cols-2 gap-4 mt-8 border-t border-slate-800/60 pt-6 text-xs text-left">
              <div>
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Simulated Cash</p>
                <p className="text-base font-black text-white font-mono mt-0.5">
                  {formatINR(user?.cash)}
                </p>
              </div>
              <div>
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Active Assets</p>
                <p className="text-base font-black text-white font-mono mt-0.5">
                  {Object.keys(user?.holdings || {}).length} positions
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Configurations Forms (2/3 Width) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Preferences configuration */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-6">
            <div className="flex items-center space-x-2 border-b border-slate-800/40 pb-4">
              <Bell size={18} className="text-emerald-400" />
              <h3 className="text-base font-bold text-white">System Notification Preferences</h3>
            </div>

            <div className="space-y-4">
              {/* Sound alert */}
              <label className="flex items-center justify-between p-3.5 bg-slate-900/20 border border-slate-800/40 hover:border-slate-800 hover:bg-slate-900/30 rounded-2xl transition cursor-pointer">
                <div className="flex items-center space-x-3.5">
                  <Volume2 className="text-slate-400" size={18} />
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Alert Sound Triggers</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Play acoustic sound node when price triggers hit targets</p>
                  </div>
                </div>
                <input 
                  type="checkbox" 
                  checked={soundPref} 
                  onChange={(e) => setSoundPref(e.target.checked)}
                  className="rounded border-slate-800 bg-slate-950 text-emerald-500 focus:ring-emerald-500/20 w-4 h-4"
                />
              </label>

              {/* Push notifications */}
              <div className="flex items-center justify-between p-3.5 bg-slate-900/20 border border-slate-800/40 hover:border-slate-800 hover:bg-slate-900/30 rounded-2xl transition">
                <div className="flex items-center space-x-3.5">
                  <Bell className="text-slate-400" size={18} />
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Desktop Web Push Notifications</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Push operating system prompts even if dashboard runs in background</p>
                  </div>
                </div>
                {pushPref ? (
                  <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-xl">
                    Authorized
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={requestNotificationPermission}
                    className="text-[10px] font-black text-slate-950 bg-emerald-500 hover:bg-emerald-600 px-3 py-1.5 rounded-xl transition"
                  >
                    Request Access
                  </button>
                )}
              </div>

              {/* Audit checks */}
              <label className="flex items-center justify-between p-3.5 bg-slate-900/20 border border-slate-800/40 hover:border-slate-800 hover:bg-slate-900/30 rounded-2xl transition cursor-pointer">
                <div className="flex items-center space-x-3.5">
                  <Key className="text-slate-400" size={18} />
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Operations Activity Tracking</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Record login transactions and price triggers in audit tables</p>
                  </div>
                </div>
                <input 
                  type="checkbox" 
                  checked={auditPref} 
                  onChange={(e) => setAuditPref(e.target.checked)}
                  className="rounded border-slate-800 bg-slate-950 text-emerald-500 focus:ring-emerald-500/20 w-4 h-4"
                />
              </label>
            </div>
          </div>

          {/* Secure Web Token Session API Keys */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 space-y-5">
            <div className="flex items-center space-x-2 border-b border-slate-800/40 pb-4">
              <Key size={18} className="text-emerald-400" />
              <h3 className="text-base font-bold text-white">Active Session Bearer Key</h3>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Verify your JavaScript Web Token (JWT) credentials used for authenticating real-time WebSocket socket rooms.
            </p>

            <div className="flex items-center bg-slate-950 border border-slate-800 rounded-2xl p-4 gap-3">
              <code className="text-[10px] text-slate-400 break-all font-mono select-all flex-1 line-clamp-2 pr-4">
                {token}
              </code>
              <button
                onClick={handleCopyToken}
                className="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl border border-slate-800/80 transition shrink-0"
                title="Copy Session Token"
              >
                {copiedToken ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Danger zone / Reset system */}
          <div className="glass-panel p-6 rounded-3xl border border-rose-500/10 space-y-5">
            <div className="flex items-center space-x-2 border-b border-slate-850 pb-4">
              <ShieldAlert size={18} className="text-rose-500" />
              <h3 className="text-base font-bold text-white">System Reset Desk</h3>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="max-w-md">
                <p className="text-xs font-bold text-slate-200">Reset Simulated Trading Portfolio</p>
                <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                  Permanently delete all transaction activity journals, active alert triggers, and holdings assets. Restores buying capacity cash back to {formatINR(INITIAL_VIRTUAL_CASH)}.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/25 hover:border-transparent font-bold text-xs rounded-xl transition duration-200 shrink-0 self-start sm:self-center"
              >
                Reset Account
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* Reset Confirmation Dialog Overlay Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6 z-50">
          <div className="glass-panel max-w-md w-full p-6 rounded-3xl border border-rose-500/20 shadow-2xl space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-800/60 pb-3">
              <div className="p-2 bg-rose-500/10 text-rose-500 rounded-xl border border-rose-500/25">
                <ShieldAlert size={20} />
              </div>
              <h3 className="text-base font-bold text-white">Confirm Simulated Reset</h3>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Are you sure you want to reset your simulated portfolio? All active alerts, transaction history lists, and holdings assets will be permanently erased. Buying cash balance returns to <strong>{formatINR(INITIAL_VIRTUAL_CASH)}</strong>.
            </p>

            <div className="flex justify-end gap-3 pt-2 text-xs">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 font-bold rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={handleReset}
                className="px-5 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl transition flex items-center gap-1.5"
              >
                {resetting ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <span>Execute Reset</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ProfileSettings;
