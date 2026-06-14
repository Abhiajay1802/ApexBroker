import React, { useState, useEffect } from 'react';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Markets from './pages/Markets';
import Watchlist from './pages/Watchlist';
import StockDetails from './pages/StockDetails';
import Portfolio from './pages/Portfolio';
import AlertsCenter from './pages/AlertsCenter';
import Activity from './pages/Activity';
import ProfileSettings from './pages/ProfileSettings';
import Admin from './pages/Admin';
import ProtectedLayout from './layouts/ProtectedLayout';
import PublicLayout from './layouts/PublicLayout';

function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  // Sync state with browser location
  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener('popstate', handleLocationChange);
    
    // Add custom helper to change paths programmatically
    window.navigateTo = (path) => {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
    };

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  const renderProtectedRoute = () => {
    if (currentPath === '/' || currentPath === '/dashboard') {
      return <Dashboard />;
    }
    if (currentPath === '/markets') {
      return <Markets />;
    }
    if (currentPath === '/watchlist') {
      return <Watchlist />;
    }
    if (currentPath.startsWith('/stock/')) {
      return <StockDetails />;
    }
    if (currentPath === '/portfolio') {
      return <Portfolio />;
    }
    if (currentPath === '/alerts') {
      return <AlertsCenter />;
    }
    if (currentPath === '/activity') {
      return <Activity />;
    }
    if (currentPath === '/profile') {
      return <ProfileSettings />;
    }
    if (currentPath === '/admin') {
      return <Admin />;
    }
    // Default fallback
    return <Dashboard />;
  };

  // Simple, bulletproof path routing mapping layouts
  const renderRoute = () => {
    switch (currentPath) {
      case '/login':
        return (
          <PublicLayout>
            <Login />
          </PublicLayout>
        );
      case '/register':
        return (
          <PublicLayout>
            <Register />
          </PublicLayout>
        );
      default:
        return (
          <ProtectedLayout>
            {renderProtectedRoute()}
          </ProtectedLayout>
        );
    }
  };

  return (
    <div className="min-h-screen text-slate-100 selection:bg-emerald-500/20">
      {renderRoute()}
    </div>
  );
}

export default App;
