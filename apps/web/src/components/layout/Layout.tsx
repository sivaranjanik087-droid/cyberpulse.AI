import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '@/store/authStore';
import { disconnectSocket } from '@/lib/socket';
import { api } from '@/lib/api';
import {
  Shield, LayoutDashboard, Radio, AlertTriangle, List, Users, Monitor,
  BarChart3, Eye, FileCode, Swords, Bell, LogOut, ChevronLeft, Menu,
  MessageSquare, Settings, ChevronDown, Zap
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/', label: 'Overview', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST', 'INCIDENT_RESPONDER', 'VIEWER'] },
  { path: '/live', label: 'Live Monitor', icon: Radio, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST', 'INCIDENT_RESPONDER'] },
  { path: '/incidents', label: 'Incidents', icon: AlertTriangle, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST', 'INCIDENT_RESPONDER'] },
  { path: '/events', label: 'Event Stream', icon: List, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST', 'INCIDENT_RESPONDER'] },
  { path: '/users', label: 'Users', icon: Users, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST'] },
  { path: '/devices', label: 'Devices', icon: Monitor, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST'] },
  { path: '/behavior', label: 'Behavior Analytics', icon: BarChart3, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST'] },
  { path: '/threat-intel', label: 'Threat Intel', icon: Eye, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST'] },
  { path: '/detection-rules', label: 'Detection Rules', icon: FileCode, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN'] },
  { path: '/response', label: 'Response Center', icon: Swords, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST', 'INCIDENT_RESPONDER'] },
  { path: '/simulation', label: 'Simulation Lab', icon: Zap, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST'] },
  { path: '/analytics', label: 'Analytics', icon: BarChart3, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST', 'VIEWER'] },
  { path: '/audit', label: 'Audit Logs', icon: List, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN'] },
  { path: '/copilot', label: 'AI Copilot', icon: MessageSquare, roles: ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST', 'INCIDENT_RESPONDER', 'VIEWER'] },
];

const ROLE_COLORS: Record<string, string> = {
  SUPER_ADMIN: 'bg-red-500/20 text-red-400',
  SECURITY_ADMIN: 'bg-orange-500/20 text-orange-400',
  SOC_ANALYST: 'bg-cyan-500/20 text-cyan-400',
  INCIDENT_RESPONDER: 'bg-green-500/20 text-green-400',
  VIEWER: 'bg-gray-500/20 text-gray-400',
};

export default function Layout() {
  const { user, clearAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const filteredNav = NAV_ITEMS.filter(item => !user?.role || item.roles.includes(user.role));
  const currentPage = NAV_ITEMS.find(n => n.path === location.pathname);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const data = await api.get<{ count: number }>('/notifications/unread-count');
        setUnreadCount(data.count);
      } catch {}
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 15000);
    return () => clearInterval(interval);
  }, [location.pathname]);

  const handleLogout = () => {
    clearAuth();
    disconnectSocket();
    navigate('/login');
  };

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'SA';

  const sidebar = (
    <div className={`flex flex-col h-full bg-cyber-surface/95 backdrop-blur-xl border-r border-cyber-border/50 transition-all duration-300 ${collapsed ? 'w-[68px]' : 'w-64'}`}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-cyber-border/50 flex-shrink-0">
        <div className="relative flex-shrink-0">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyber-accent to-cyan-400 flex items-center justify-center shadow-lg shadow-cyber-accent/20">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-cyber-surface" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <div className="font-bold text-sm text-cyber-text tracking-wide">CYBERPULSE</div>
            <div className="text-[10px] text-cyber-muted/60 tracking-widest uppercase">AI Defense</div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {filteredNav.map(item => {
          const Icon = item.icon;
          const active = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 ${
                active
                  ? 'bg-cyber-accent/10 text-cyber-accent border-l-2 border-cyber-accent shadow-sm shadow-cyber-accent/5'
                  : 'text-cyber-muted hover:text-cyber-text hover:bg-cyber-card/50 border-l-2 border-transparent'
              }`}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : undefined}
            >
              <Icon className={`w-[18px] h-[18px] flex-shrink-0 transition-colors ${active ? 'text-cyber-accent' : 'text-cyber-muted group-hover:text-cyber-text'}`} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User Section */}
      <div className="border-t border-cyber-border/50 p-3 flex-shrink-0">
        {!collapsed ? (
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-cyber-card/50 transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyber-accent to-cyan-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {initials}
              </div>
              <div className="flex-1 text-left min-w-0">
                <div className="text-sm font-medium text-cyber-text truncate">{user?.name || 'Admin'}</div>
                <div className="text-[10px] text-cyber-muted/60 truncate">{user?.role?.replace('_', ' ')}</div>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 text-cyber-muted/40 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
            </button>
            {showUserMenu && (
              <div className="absolute bottom-full left-0 right-0 mb-2 glass rounded-lg p-1.5 shadow-xl animate-fade-in z-50">
                <button onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 rounded-md transition-colors">
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            )}
          </div>
        ) : (
          <button onClick={handleLogout} className="w-full flex justify-center p-2 text-cyber-muted hover:text-red-400 transition-colors rounded-lg hover:bg-red-500/10" title="Sign Out">
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      <div className="hidden md:block">{sidebar}</div>
      {mobileOpen && <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden" onClick={() => setMobileOpen(false)} />}
      {mobileOpen && <div className="fixed left-0 top-0 h-full z-50 md:hidden">{sidebar}</div>}

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="glass h-14 flex items-center justify-between px-4 md:px-6 border-b border-cyber-border/30 flex-shrink-0 z-30">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden text-cyber-muted hover:text-cyber-text p-1">
              <Menu className="w-5 h-5" />
            </button>
            <button onClick={() => setCollapsed(!collapsed)} className="hidden md:block text-cyber-muted hover:text-cyber-text p-1 transition-colors rounded hover:bg-cyber-card/50">
              <ChevronLeft className={`w-4 h-4 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`} />
            </button>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold text-cyber-text">
                {currentPage?.label || 'Dashboard'}
              </h1>
              <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-500/10 border border-green-500/20">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[10px] text-green-400 font-medium uppercase tracking-wider">Live</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/copilot" className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyber-accent/10 border border-cyber-accent/20 text-cyber-accent text-xs font-medium hover:bg-cyber-accent/20 transition-colors">
              <MessageSquare className="w-3.5 h-3.5" /> AI Copilot
            </Link>
            <Link to="/incidents" className="relative p-2 rounded-lg text-cyber-muted hover:text-cyber-text hover:bg-cyber-card/50 transition-colors">
              <Bell className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
            <div className="hidden md:flex items-center gap-2 pl-3 border-l border-cyber-border/30">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyber-accent to-cyan-500 flex items-center justify-center text-white text-xs font-bold">
                {initials}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
