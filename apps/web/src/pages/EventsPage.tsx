import React, { useState } from 'react';
import { useApi } from '@/hooks/useApi';
import { List, ChevronLeft, ChevronRight } from 'lucide-react';

function SeverityBadge({ severity }: { severity: string }) {
  const cls: Record<string, string> = { CRITICAL: 'badge-critical', HIGH: 'badge-high', MEDIUM: 'badge-medium', LOW: 'badge-low', INFO: 'badge-info' };
  return <span className={cls[severity] || 'badge-info'}>{severity}</span>;
}

export default function EventsPage() {
  const [page, setPage] = useState(1);
  const [eventType, setEventType] = useState('');
  const [severity, setSeverity] = useState('');
  const qs = `?page=${page}&pageSize=30${eventType ? `&eventType=${eventType}` : ''}${severity ? `&severity=${severity}` : ''}`;
  const { data, loading } = useApi<any>(`/events${qs}`);

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-cyber-accent/30 border-t-cyber-accent rounded-full animate-spin" />
        <p className="text-cyber-muted text-sm animate-pulse">Loading event stream...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20">
            <List className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-cyber-text">Event Stream</h2>
            <p className="text-xs text-cyber-muted/60">{data?.total || 0} total events captured</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 animate-fade-in-up stagger-1">
        <select className="input-field w-full sm:w-48" value={eventType} onChange={e => { setEventType(e.target.value); setPage(1); }}>
          <option value="">All Event Types</option>
          {['LOGIN_SUCCESS', 'LOGIN_FAILURE', 'NEW_DEVICE', 'PASSWORD_CHANGE', 'PRIVILEGE_CHANGE', 'FILE_ACCESS', 'MASS_FILE_ACCESS', 'API_REQUEST', 'UNUSUAL_API_VOLUME', 'DATA_TRANSFER', 'LOCATION_CHANGE', 'SESSION_CREATED', 'SESSION_TERMINATED', 'MFA_FAILURE', 'ADMIN_ACTION'].map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="input-field w-full sm:w-36" value={severity} onChange={e => { setSeverity(e.target.value); setPage(1); }}>
          <option value="">All Severity</option>
          {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card overflow-x-auto animate-fade-in-up stagger-2">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[11px] text-cyber-muted/60 uppercase tracking-wider border-b border-cyber-border/30">
              <th className="text-left py-3.5 px-3 font-semibold">Time</th>
              <th className="text-left py-3.5 px-3 font-semibold">Event Type</th>
              <th className="text-left py-3.5 px-3 font-semibold">Severity</th>
              <th className="text-left py-3.5 px-3 font-semibold">Source</th>
              <th className="text-left py-3.5 px-3 font-semibold">IP</th>
              <th className="text-left py-3.5 px-3 font-semibold">Location</th>
              <th className="text-right py-3.5 px-3 font-semibold">Anomaly</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items || []).map((evt: any) => (
              <tr key={evt.id} className="border-b border-cyber-border/20 hover:bg-cyber-card/30 transition-colors">
                <td className="py-3.5 px-3 font-mono text-xs text-cyber-muted">{new Date(evt.timestamp).toLocaleString()}</td>
                <td className="py-3.5 px-3 font-mono text-xs text-cyber-accent">{evt.eventType}</td>
                <td className="py-3.5 px-3"><SeverityBadge severity={evt.severity} /></td>
                <td className="py-3.5 px-3 text-xs">{evt.source}</td>
                <td className="py-3.5 px-3 font-mono text-xs">{evt.ip || '-'}</td>
                <td className="py-3.5 px-3 text-xs text-cyber-muted">{evt.location || '-'}</td>
                <td className="py-3.5 px-3 text-right">
                  {evt.anomalyScore != null ? (
                    <div className="inline-flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-cyber-bg rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{
                          width: `${evt.anomalyScore * 100}%`,
                          background: evt.anomalyScore >= 0.7 ? '#ef4444' : evt.anomalyScore >= 0.4 ? '#f97316' : '#22c55e'
                        }} />
                      </div>
                      <span className="font-mono text-xs text-cyber-muted">{(evt.anomalyScore * 100).toFixed(0)}%</span>
                    </div>
                  ) : <span className="text-xs text-cyber-muted">-</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between animate-fade-in-up stagger-3">
        <span className="text-xs text-cyber-muted">Page {page} of {data?.pageCount || 1}</span>
        <div className="flex gap-2">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-secondary text-xs disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
          <button disabled={page >= (data?.pageCount || 1)} onClick={() => setPage(p => p + 1)} className="btn-secondary text-xs disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
        </div>
      </div>
    </div>
  );
}
