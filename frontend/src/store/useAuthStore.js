import { create } from 'zustand';
import api from '../services/api';

export const useAuthStore = create((set) => ({
  user: null,
  token: localStorage.getItem('token'),
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, ...userData } = response.data;
      
      localStorage.setItem('token', token);
      set({ user: userData, token, loading: false });
      return true;
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed. Please check credentials.';
      set({ error: message, loading: false });
      return false;
    }
  },

  register: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/auth/register', { email, password });
      const { token, ...userData } = response.data;

      localStorage.setItem('token', token);
      set({ user: userData, token, loading: false });
      return true;
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed.';
      set({ error: message, loading: false });
      return false;
    }
  },

  loadUser: async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      set({ user: null, token: null });
      return false;
    }
    
    set({ loading: true, error: null });
    try {
      const response = await api.get('/auth/me');
      set({ user: response.data, loading: false });
      return true;
    } catch (error) {
      localStorage.removeItem('token');
      set({ user: null, token: null, loading: false });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    set({ user: null, token: null, error: null });
  },

  updateStoreUser: (updatedUser) => {
    set({ user: updatedUser });
  },

  clearError: () => set({ error: null }),
}));

// Listen to global logout event triggered by API interceptor
if (typeof window !== 'undefined') {
  window.addEventListener('auth-logout', () => {
    useAuthStore.getState().logout();
  });
}
