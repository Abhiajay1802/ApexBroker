import { create } from 'zustand';
import api from '../services/api';
import { useAuthStore } from './useAuthStore';

// Helper to generate seed historical data so charts aren't blank initially
const generateHistorySeed = (basePrice, count = 15) => {
  const data = [];
  const now = Date.now();
  for (let i = count - 1; i >= 0; i--) {
    const time = new Date(now - i * 5000); // 5s intervals
    const randomShift = (Math.random() - 0.49) * (basePrice * 0.005);
    data.push({
      price: parseFloat((basePrice - randomShift).toFixed(2)),
      timestamp: time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    });
  }
  return data;
};

export const useStockStore = create((set, get) => ({
  stocks: [],
  selectedSymbol: 'TSLA',
  historyData: {},
  loading: false,
  error: null,
  lastUpdated: null,

  setSelectedSymbol: (symbol) => set({ selectedSymbol: symbol.toUpperCase() }),

  fetchStocks: async (showLoading = true) => {
    if (showLoading) {
      set({ loading: true, error: null });
    } else {
      set({ error: null });
    }
    try {
      const response = await api.get('/stocks');
      const stocks = response.data;
      
      // Seed initial history data for each stock if not already populated
      const currentHistory = { ...get().historyData };
      stocks.forEach((stock) => {
        if (!currentHistory[stock.symbol] || currentHistory[stock.symbol].length === 0) {
          currentHistory[stock.symbol] = generateHistorySeed(stock.price);
        }
      });

      set({ 
        stocks, 
        historyData: currentHistory, 
        loading: false,
        lastUpdated: new Date()
      });
    } catch (error) {
      set({ 
        error: error.response?.data?.message || 'Failed to fetch stocks.', 
        loading: false 
      });
    }
  },

  updateStockPrice: (update) => {
    const { symbol, price, change, changePercent, high, low, open, updatedAt } = update;
    const stocks = get().stocks.map((stock) =>
      stock.symbol === symbol ? { ...stock, price, change, changePercent, high, low, open: open ?? stock.open } : stock
    );

    // Update history cache
    const historyData = { ...get().historyData };
    const stockHistory = historyData[symbol] ? [...historyData[symbol]] : [];
    
    const timeLabel = new Date(updatedAt).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });

    stockHistory.push({ price, timestamp: timeLabel });
    
    // Cap buffer at 30 ticks
    if (stockHistory.length > 30) {
      stockHistory.shift();
    }
    
    historyData[symbol] = stockHistory;

    set({ 
      stocks, 
      historyData, 
      lastUpdated: new Date(updatedAt)
    });
  },

  toggleSubscription: async (symbol) => {
    const user = useAuthStore.getState().user;
    if (!user) return;

    const currentSubs = user.subscriptions || [];
    let newSubs;

    if (currentSubs.includes(symbol)) {
      newSubs = currentSubs.filter((s) => s !== symbol);
    } else {
      newSubs = [...currentSubs, symbol];
    }

    try {
      const response = await api.put('/stocks/subscriptions', { subscriptions: newSubs });
      // Update user in auth store
      useAuthStore.getState().updateStoreUser(response.data);
      
      // Request Socket.IO client room sync
      window.dispatchEvent(new CustomEvent('sync-socket-rooms', { detail: newSubs }));
      
      // If we unsubscribed from the currently selected symbol, select another subscribed symbol if available
      if (newSubs.length > 0 && !newSubs.includes(get().selectedSymbol)) {
        set({ selectedSymbol: newSubs[0] });
      } else if (newSubs.length === 0) {
        set({ selectedSymbol: '' });
      }

      return true;
    } catch (error) {
      console.error('[Stock Store] Failed to toggle subscription:', error);
      return false;
    }
  },

  updateHoldings: async (symbol, quantity) => {
    try {
      const response = await api.put('/stocks/holdings', { symbol, quantity });
      useAuthStore.getState().updateStoreUser(response.data);
      return true;
    } catch (error) {
      console.error('[Stock Store] Failed to update holdings:', error);
      return false;
    }
  },

  // ----------------------------------------------------
  // SIMULATED TRADE ACTIONS
  // ----------------------------------------------------
  executeTrade: async (symbol, type, quantity) => {
    try {
      const response = await api.post('/stocks/trade', { symbol, type, quantity });
      useAuthStore.getState().updateStoreUser(response.data);
      return { success: true };
    } catch (error) {
      console.error('[Stock Store] Trade execution error:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Trade execution failed.' 
      };
    }
  },

  // ----------------------------------------------------
  // PRICE ALERTS ACTIONS
  // ----------------------------------------------------
  createAlert: async (symbol, targetPrice, condition) => {
    try {
      const response = await api.post('/stocks/alerts', { symbol, targetPrice, condition });
      useAuthStore.getState().updateStoreUser(response.data);
      return { success: true };
    } catch (error) {
      console.error('[Stock Store] Alert creation error:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Alert creation failed.' 
      };
    }
  },

  deleteAlert: async (alertId) => {
    try {
      const response = await api.delete(`/stocks/alerts/${alertId}`);
      useAuthStore.getState().updateStoreUser(response.data);
      return { success: true };
    } catch (error) {
      console.error('[Stock Store] Alert deletion error:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Alert deletion failed.' 
      };
    }
  },

  // ----------------------------------------------------
  // ACCOUNT RESET ACTION
  // ----------------------------------------------------
  resetAccount: async () => {
    try {
      const response = await api.post('/stocks/reset');
      useAuthStore.getState().updateStoreUser(response.data);
      return true;
    } catch (error) {
      console.error('[Stock Store] Account reset error:', error);
      return false;
    }
  }
}));


