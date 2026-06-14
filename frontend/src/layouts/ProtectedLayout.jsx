import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useStockStore } from '../store/useStockStore';
import Sidebar from '../components/Sidebar';
import { motion, AnimatePresence } from 'framer-motion';
import { formatINR } from '../utils/currency';
import { BellRing, X } from 'lucide-react';

const ProtectedLayout = ({ children }) => {
  const { user, token, loadUser } = useAuthStore();
  const fetchStocks = useStockStore((state) => state.fetchStocks);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const initAuth = async () => {
      if (!token) {
        setCheckingAuth(false);
        window.location.href = '/login';
        return;
      }

      const success = await loadUser();
      if (!success) {
        window.location.href = '/login';
        return;
      }

      await fetchStocks();
      setCheckingAuth(false);
    };

    initAuth();
  }, [token, loadUser, fetchStocks]);

  // Listen for real-time price alert trigger events
  useEffect(() => {
    const handleAlertTriggered = (event) => {
      const { alert, currentPrice } = event.detail;
      const id = Math.random().toString(36).substring(2, 9);
      
      const newToast = {
        id,
        symbol: alert.symbol,
        targetPrice: alert.targetPrice,
        condition: alert.condition,
        currentPrice,
        timestamp: new Date()
      };
      
      setToasts(prev => [newToast, ...prev]);

      // Play system alert sound or trigger browser notification if allowed
      if (Notification.permission === 'granted') {
        new Notification(`ðŸš¨ ApexBroker Alert: ${alert.symbol}`, {
          body: `${alert.symbol} crossed ${alert.condition} ${formatINR(alert.targetPrice)} (Current: ${formatINR(currentPrice)})`
        });
      }

      // Auto-remove toast after 6 seconds
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, 6000);
    };

    window.addEventListener('alert-triggered', handleAlertTriggered);
    
    // Request permission for push notifications
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    return () => {
      window.removeEventListener('alert-triggered', handleAlertTriggered);
    };
  }, []);

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  if (checkingAuth || !user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-darkBg text-slate-100">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
          <p className="text-slate-400 font-medium tracking-wide animate-pulse">
            Authenticating Secure Session...
          </p>
        </div>
      </div>
    );
  }

  const currentPath = window.location.pathname;

  return (
    <div className="flex bg-darkBg text-slate-100 min-h-screen font-sans overflow-x-hidden">
      {/* Global Sidebar */}
      <Sidebar currentPath={currentPath} />

      {/* Main content body */}
      <main className="flex-1 min-w-0 min-h-screen flex flex-col relative overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPath}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex-1 p-6 md:p-8"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Real-time floating Alerts Toasts Container */}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-3 w-full max-w-sm pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -8, scale: 0.98, x: 16 }}
              animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95, x: 100 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="glass-panel p-4 rounded-2xl border-l-4 border-l-rose-500 border-white/5 shadow-2xl flex gap-3 pointer-events-auto items-start relative overflow-hidden"
            >
              {/* Pulsing indicator background */}
              <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full blur-xl pointer-events-none"></div>

              <div className="p-2.5 bg-rose-500/10 rounded-xl text-rose-400 border border-rose-500/20 shrink-0">
                <BellRing size={20} className="live-indicator" />
              </div>

              <div className="flex-1 min-w-0 pr-4">
                <div className="flex justify-between items-baseline mb-0.5">
                  <h4 className="text-sm font-bold text-white font-mono">{toast.symbol} Triggered</h4>
                  <span className="text-[10px] text-slate-500 font-medium">
                    {toast.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Price hit <span className="font-semibold text-rose-400 font-mono">{toast.condition} {formatINR(toast.targetPrice)}</span>. Current stream price: <span className="font-bold text-white font-mono">{formatINR(toast.currentPrice)}</span>
                </p>
              </div>

              <button
                onClick={() => removeToast(toast.id)}
                className="text-slate-400 hover:text-white transition p-1 rounded-lg hover:bg-slate-800/60"
              >
                <X size={14} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ProtectedLayout;


