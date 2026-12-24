import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, Eye, EyeOff } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  const { user, token, login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && token) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, token, navigate]);

  const handleLoginSubmit = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      console.error("Login Error:", err);
      const errMsg = err.response?.data?.error || err.message || 'Invalid email or password';
      setError(errMsg === 'Network Error' ? 'Network Error: Cannot connect to API backend server.' : errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoClick = async (e, demoEmail, demoPass) => {
    if (e) e.preventDefault();
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
    setSubmitting(true);
    try {
      await login(demoEmail, demoPass);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      console.error("Demo Login Error:", err);
      const errMsg = err.response?.data?.error || err.message || 'Invalid email or password';
      setError(errMsg === 'Network Error' ? 'Network Error: Cannot connect to API backend server.' : errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d111d] flex flex-col items-center justify-center p-4 relative font-sans overflow-hidden">
      {/* Background Glow Accents */}
      <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/3 w-96 h-96 bg-sky-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl z-10 backdrop-blur-md">
        {/* BRAND LOGO HEADER */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-indigo-600 text-white font-black text-xl shadow-lg shadow-indigo-600/30 mb-3">
            E
          </div>
          <h2 className="text-2xl font-black text-white tracking-wider">ENTERPRISE.AI</h2>
          <span className="text-[11px] font-extrabold text-indigo-400 uppercase tracking-widest block mt-0.5">
            AI OPERATIONS PORTAL
          </span>
          <p className="text-slate-400 text-xs mt-2 font-medium">Sign in to your authorized enterprise workspace</p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs font-semibold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs font-medium">
          <div>
            <label className="block font-semibold text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30"
                placeholder="admin@enterprise.com"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30"
                placeholder="••••••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-slate-500 hover:text-slate-300"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2 mt-2"
          >
            {submitting ? 'Authenticating...' : 'Sign In to Workspace'}
          </button>
        </form>

        {/* DEMO ACCELERATORS */}
        <div className="mt-8 pt-6 border-t border-slate-800">
          <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block mb-3 text-center">
            Role Quick Logins
          </span>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={(e) => handleDemoClick(e, 'admin@enterprise.com', 'Admin@123456')}
              className="py-2 px-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 rounded-xl text-indigo-300 font-bold text-[11px] transition-colors text-center"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={(e) => handleDemoClick(e, 'manager@enterprise.com', 'Manager@123456')}
              className="py-2 px-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 rounded-xl text-indigo-300 font-bold text-[11px] transition-colors text-center"
            >
              Manager
            </button>
            <button
              type="button"
              onClick={(e) => handleDemoClick(e, 'employee1@enterprise.com', 'Employee@123456')}
              className="py-2 px-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 rounded-xl text-indigo-300 font-bold text-[11px] transition-colors text-center"
            >
              Employee
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
