import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';

const PublicLayout = ({ children }) => {
  const { user, token } = useAuthStore();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    if (token && user) {
      window.location.href = '/';
    } else {
      setCheckingAuth(false);
    }
  }, [token, user]);

  if (checkingAuth) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-darkBg">
        <div className="w-8 h-8 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  return <>{children}</>;
};

export default PublicLayout;
