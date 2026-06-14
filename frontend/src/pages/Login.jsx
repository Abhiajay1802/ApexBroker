import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { TrendingUp, Mail, Lock, LogIn, ArrowRight } from 'lucide-react';

const Login = () => {
  const { login, error, loading, clearError } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    
    if (!email || !password) {
      setValidationError('Please fill in all fields');
      return;
    }

    const success = await login(email, password);
    if (success) {
      window.location.href = '/';
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-darkBg px-4 relative overflow-hidden">
      {/* Decorative gradient blur background objects */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full filter blur-[100px]" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full filter blur-[100px]" />

      <div className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="flex flex-col items-center justify-center mb-8 text-center">
          <div className="p-3 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-emerald-400 mb-3">
            <TrendingUp size={32} />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white font-sans">
            APEX<span className="text-emerald-400 font-extrabold">BROKER</span>
          </h1>
          <p className="text-sm text-slate-400 font-medium mt-1">Real-time Stock Trading Client Dashboard</p>
        </div>

        {/* Form Panel */}
        <div className="glass-panel p-8 rounded-3xl border border-white/5 shadow-2xl">
          <h2 className="text-xl font-bold text-white mb-6">Welcome Back</h2>

          {/* Error Banner */}
          {(error || validationError) && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs font-semibold mb-4 animate-shake">
              {validationError || error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Mail size={16} />
                </div>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-900/60 border border-slate-800 rounded-xl text-sm font-medium text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/60 transition"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock size={16} />
                </div>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-900/60 border border-slate-800 rounded-xl text-sm font-medium text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/60 transition"
                  required
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 flex items-center justify-center space-x-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-700 disabled:opacity-50 text-slate-950 font-bold rounded-xl transition duration-200 shadow-lg shadow-emerald-500/10"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <LogIn size={16} />
                  <span>Access Dashboard</span>
                </>
              )}
            </button>
          </form>

          {/* Helper links */}
          <div className="mt-6 text-center">
            <p className="text-xs text-slate-400 font-medium">
              Don't have an account?{' '}
              <a
                href="/register"
                onClick={(e) => {
                  e.preventDefault();
                  window.navigateTo('/register');
                }}
                className="text-emerald-400 font-bold hover:underline inline-flex items-center gap-0.5"
              >
                Create Account <ArrowRight size={10} />
              </a>
            </p>
          </div>
        </div>

        {/* Demo Credentials Hint */}
        <div className="mt-4 text-center text-xs text-slate-500 bg-slate-900/30 py-2.5 px-4 rounded-xl border border-white/5">
          <p className="font-semibold text-slate-400 mb-0.5">💡 Demo Accounts Autocreated On-Demand</p>
          <p>Register with any email/password, or use <strong className="text-slate-400">demo@apex.com</strong> / <strong className="text-slate-400">password</strong></p>
        </div>
      </div>
    </div>
  );
};

export default Login;
