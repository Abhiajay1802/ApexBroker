import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuthStore } from '../store/useAuthStore';
import { useStockStore } from '../store/useStockStore';

export const useSocket = () => {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const updateStockPrice = useStockStore((state) => state.updateStockPrice);
  
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    // Only connect if we have a token and user is logged in
    if (!token || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setIsConnected(false);
      }
      return;
    }

    console.log('[Socket Hook] Initializing authenticated WebSocket connection...');
    
    // Connect to Socket.IO. Note that Vite proxies this path correctly.
    const socket = io({
      auth: { token },
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[Socket Hook] WebSocket Connected. Socket ID:', socket.id);
      setIsConnected(true);
      
      // Sync initial rooms based on current user subscriptions
      if (user.subscriptions) {
        socket.emit('syncSubscriptions', user.subscriptions);
      }
    });

    socket.on('disconnect', () => {
      console.log('[Socket Hook] WebSocket Disconnected.');
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('[Socket Hook] WebSocket Connection Error:', error.message);
      setIsConnected(false);
    });

    // Listen for live stock price updates
    socket.on('stockUpdate', (data) => {
      // Feed update to Zustand stock store
      updateStockPrice(data);
    });

    socket.on('liveMarketUpdate', (data) => {
      updateStockPrice(data);
    });

    // Listen for price alert triggers
    socket.on('alertTriggered', (data) => {
      console.log('[Socket Hook] Price Alert Triggered:', data);
      // Dispatch custom event for UI toast notifications
      window.dispatchEvent(new CustomEvent('alert-triggered', { detail: data }));
      // Reload user to update alerts status and audit activities trail
      useAuthStore.getState().loadUser();
    });

    // Listen to custom subscription change event from Zustand toggleSubscription action
    const handleSyncRooms = (e) => {
      const symbols = e.detail;
      if (socket.connected) {
        socket.emit('syncSubscriptions', symbols);
      }
    };

    window.addEventListener('sync-socket-rooms', handleSyncRooms);

    return () => {
      console.log('[Socket Hook] Cleaning up socket connection...');
      window.removeEventListener('sync-socket-rooms', handleSyncRooms);
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [token, user, updateStockPrice]);

  return { isConnected };
};

