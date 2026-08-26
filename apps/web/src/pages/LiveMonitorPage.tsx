import React, { useState, useEffect, useRef } from 'react';
import { useApi } from '@/hooks/useApi';
import { getSocket } from '@/lib/socket';
import { Radio, Search, Filter, Wifi, Clock, Globe, Shield } from 'lucide-react';

function SeverityBadge({ severity }: { severity: string }) {
  const cls: Record<string, string> = { CRITICAL: 'badge-critical', HIGH: 'badge-high', MEDIUM: 'badge-medium', LOW: 'badge-low', INFO: 'badge-info' };
  return <span className={cls[severity] || 'badge-info'}>{severity}</span>;
}

export default function LiveMonitorPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [filter, setFilter] = useState('');
  const [sevFilter, setSevFilter] = useState('');
  const [newCount, setNewCount] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const { data } = useApi<any>('/events?pageSize=50');

  useEffect(() => { if (data?.items) setEvents(data.items); }, [data]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const handler = (event: any) => {
      setEvents(prev => [event, ...prev].slice(0, 200));
      setNewCount(c => c + 1);
    };
    socket.on('security:event', handler);
    return () => { socket.off('security:event', handler); };
  }, []);

  useEffect(() => { if (newCount > 0) { const t = setTimeout(() => setNewCount(0), 2000); return () => clearTimeout(t); } }, [newCount]);

  const filtered = events.filter(e => {
    if (filter && !e.eventType?.toLowerCase().includes(filter) && !e.ip?.includes(filter) && !e.source?.toLowerCase().includes(filter)) return false;
    if (sevFilter && e.severity !== sevFilter) return false;
    return true;
  });

  const stats = {
    total: events.length,
    critical: events.filter(e => e.severity === 'CRITICAL').length,
    high: events.filter(e => e.severity === 'HIGH').length,
    avgAnomaly: events.filter(e => e.anomalyScore != null).length
      ? (events.filter(e => e.anomalyScore != null).reduce((s: number, e: any) => s + e.anomalyScore, 0) / events.filter(e => e.anomalyScore != null).length * 100).toFixed(0)
      : '0',
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="relative p-2 rounded-xl bg-green-500/10 border border-green-500/20">
            <Radio className="w-5 h-5 text-green-400" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-ping" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-cyber-text">Live Security Monitor</h2>
            <p className="text-xs text-cyber-muted/60">Real-time event stream with WebSocket feed</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5 text-green-400"><Wifi className="w-3.5 h-3.5" /> Connected</div>
          <div className="flex items-center gap-1.5 text-cyber-muted"><Clock className="w-3.5 h-3.5" /> {newCount > 0 ? `${newCount} new` : 'Live'}</div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 animate-fade-in-up stagger-1">
        <div className="stat-card text-center py-3">
          <div className="text-2xl font-bold text-cyan-400">{stats.total}</div>
          <div className="text-[10px] text-cyber-muted/60 uppercase tracking-wider">Total Events</div>
        </div>
        <div className="stat-card text-center py-3">
          <div className="text-2xl font-bold text-red-400">{stats.critical}</div>
          <div className="text-[10px] text-cyber-muted/60 uppercase tracking-wider">Critical</div>
        </div>
        <div className="stat-card text-center py-3">
          <div className="text-2xl font-bold text-orange-400">{stats.high}</div>
          <div className="text-[10px] text-cyber-muted/60 uppercase tracking-wider">High</div>
        </div>
        <div className="stat-card text-center py-3">
          <div className="text-2xl font-bold text-cyan-400">{stats.avgAnomaly}%</div>
          <div className="text-[10px] text-cyber-muted/60 uppercase tracking-wider">Avg Anomaly</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 animate-fade-in-up stagger-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-cyber-muted/40" />
          <input className="input-field pl-9" placeholder="Filter by type, IP, source..." value={filter} onChange={e => setFilter(e.target.value)} />
        </div>
        <select className="input-field w-44 appearance-none" value={sevFilter} onChange={e => setSevFilter(e.target.value)}>
          <option value="">All Severities</option>
          {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Event Table */}
      <div ref={listRef} className="card overflow-y-auto max-h-[calc(100vh-380px)] animate-fade-in-up stagger-3">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="text-[11px] text-cyber-muted/60 uppercase tracking-wider border-b border-cyber-border/30">
              <th className="text-left py-3 px-3 font-semibold bg-cyber-card">Time</th>
              <th className="text-left py-3 px-3 font-semibold bg-cyber-card">Source</th>
              <th className="text-left py-3 px-3 font-semibold bg-cyber-card">Event Type</th>
              <th className="text-left py-3 px-3 font-semibold bg-cyber-card">Severity</th>
              <th className="text-left py-3 px-3 font-semibold bg-cyber-card">IP</th>
              <th className="text-left py-3 px-3 font-semibold bg-cyber-card">Location</th>
              <th className="text-right py-3 px-3 font-semibold bg-cyber-card">Anomaly</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((evt, i) => (
              <tr key={evt.id || i} className={`border-b border-cyber-border/20 hover:bg-cyber-card/30 transition-colors ${i === 0 && newCount > 0 ? 'bg-cyber-accent/5 animate-fade-in' : ''}`}>
                <td className="py-3 px-3 font-mono text-xs text-cyber-muted">{new Date(evt.timestamp).toLocaleTimeString()}</td>
                <td className="py-3 px-3 text-xs text-cyber-text">{evt.source}</td>
                <td className="py-3 px-3 font-mono text-xs text-cyber-accent font-medium">{evt.eventType}</td>
                <td className="py-3 px-3"><SeverityBadge severity={evt.severity} /></td>
                <td className="py-3 px-3 font-mono text-xs text-cyber-muted">{evt.ip || '-'}</td>
                <td className="py-3 px-3 text-xs text-cyber-muted">{evt.location || '-'}</td>
                <td className="py-3 px-3 text-right">
                  {evt.anomalyScore != null ? (
                    <div className="inline-flex items-center gap-1.5">
                      <div className="w-12 h-1 bg-cyber-bg rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{
                          width: `${evt.anomalyScore * 100}%`,
                          background: evt.anomalyScore >= 0.7 ? '#ef4444' : evt.anomalyScore >= 0.4 ? '#f97316' : '#22c55e'
                        }} />
                      </div>
                      <span className="font-mono text-xs text-cyber-muted">{(evt.anomalyScore * 100).toFixed(0)}%</span>
                    </div>
                  ) : <span className="text-xs text-cyber-muted/40">-</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
