import axios from 'axios';

const api = axios.create({
  baseURL: "https://apexbroker.onrender.com/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to inject JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token expiry (401 unauthorized)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('[API Interceptor] Token expired or invalid. Clearing session.');
      localStorage.removeItem('token');
      // Dispatch a storage event or window event so that stores can pick it up
      window.dispatchEvent(new Event('auth-logout'));
    }
    return Promise.reject(error);
  }
);

export default api;
