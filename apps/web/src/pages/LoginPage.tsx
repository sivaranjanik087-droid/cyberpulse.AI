import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/store/authStore';
import { api } from '@/lib/api';
import { connectSocket } from '@/lib/socket';
import { Shield, AlertTriangle, Lock, Eye, EyeOff, Fingerprint } from 'lucide-react';

function GridBackground() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none">
      <div className="absolute inset-0" style={{
        backgroundImage: `
          linear-gradient(rgba(6,182,212,0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(6,182,212,0.03) 1px, transparent 1px)
        `,
        backgroundSize: '60px 60px',
      }} />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyber-accent/[0.02] to-transparent" style={{
        animation: 'grid-scan 8s linear infinite',
      }} />
      {[...Array(6)].map((_, i) => (
        <div key={i} className="absolute rounded-full bg-cyber-accent/5 blur-xl animate-float"
          style={{
            width: `${80 + i * 40}px`,
            height: `${80 + i * 40}px`,
            left: `${10 + i * 15}%`,
            top: `${20 + (i % 3) * 25}%`,
            animationDelay: `${i * 0.5}s`,
          }}
        />
      ))}
    </div>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState('admin@cyberpulse.dev');
  const [password, setPassword] = useState('admin123456');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);
  const { setAuth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { setMounted(true); }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await api.post<any>('/auth/login', { email, password });
      api.setTokens(data.accessToken, data.refreshToken);
      connectSocket(data.accessToken);
      setAuth(data.user, data.accessToken, data.refreshToken);
      navigate('/');
    } catch {
      setError('Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <GridBackground />

      <div className={`w-full max-w-md px-4 relative z-10 transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="text-center mb-10">
          <div className="relative inline-block mb-6">
            <div className="absolute inset-0 bg-cyber-accent/20 rounded-full blur-2xl animate-pulse-glow" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-cyber-accent/20 to-cyan-500/10 border border-cyber-accent/30 flex items-center justify-center">
              <Shield className="w-10 h-10 text-cyber-accent" />
            </div>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-cyber-accent to-cyan-300 bg-clip-text text-transparent mb-2">
            CYBERPULSE AI
          </h1>
          <p className="text-cyber-muted text-sm tracking-widest uppercase">
            Behavioral Cyber Defense Platform
          </p>
          <div className="mt-3 flex items-center justify-center gap-2 text-xs text-cyber-muted/60">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span>Real-time threat detection active</span>
          </div>
        </div>

        <div className="glass rounded-2xl p-8 shadow-2xl shadow-cyber-accent/5">
          <div className="flex items-center gap-2 mb-6">
            <Fingerprint className="w-5 h-5 text-cyber-accent" />
            <h2 className="text-lg font-semibold text-cyber-text">Secure Login</h2>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-cyber-muted uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="input-field pl-10"
                  required
                  placeholder="analyst@agency.gov"
                />
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-cyber-muted/40">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" /></svg>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-cyber-muted uppercase tracking-wider">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="input-field pl-10 pr-10"
                  required
                  placeholder="Enter your password"
                />
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-cyber-muted/40">
                  <Lock className="w-4 h-4" />
                </div>
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-cyber-muted/40 hover:text-cyber-accent transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 p-3 rounded-lg animate-fade-in">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 py-3">
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                  Authenticating...
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4" />
                  Access Dashboard
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-cyber-border/50">
            <div className="flex items-center justify-center gap-3 text-xs text-cyber-muted/50">
              <div className="w-1 h-1 rounded-full bg-cyber-accent/40" />
              <span>Demo: <span className="text-cyber-accent/70">admin@cyberpulse.dev</span> / <span className="text-cyber-accent/70">admin123456</span></span>
              <div className="w-1 h-1 rounded-full bg-cyber-accent/40" />
            </div>
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className="text-[10px] text-cyber-muted/30 tracking-wider uppercase">
            AI-Powered Threat Detection &bull; Autonomous Response &bull; Zero Trust Architecture
          </p>
        </div>
      </div>
    </div>
  );
}
