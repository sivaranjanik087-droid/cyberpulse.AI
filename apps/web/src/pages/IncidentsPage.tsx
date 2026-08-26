import React, { useState } from 'react';
import { useApi } from '@/hooks/useApi';
import { Link } from 'react-router-dom';
import { AlertTriangle, Search, Filter, ArrowRight } from 'lucide-react';

function SeverityBadge({ severity }: { severity: string }) {
  const cls: Record<string, string> = { CRITICAL: 'badge-critical', HIGH: 'badge-high', MEDIUM: 'badge-medium', LOW: 'badge-low', INFO: 'badge-info' };
  return <span className={cls[severity] || 'badge-info'}>{severity}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    OPEN: 'bg-red-500/15 text-red-400 border border-red-500/25',
    INVESTIGATING: 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/25',
    CONTAINED: 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/25',
    RESOLVED: 'bg-green-500/15 text-green-400 border border-green-500/25',
    FALSE_POSITIVE: 'bg-gray-500/15 text-gray-400 border border-gray-500/25',
  };
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${colors[status] || 'bg-gray-500/15 text-gray-400 border border-gray-500/25'}`}>{status.replace('_', ' ')}</span>;
}

export default function IncidentsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const qs = statusFilter ? `?status=${statusFilter}` : '';
  const { data } = useApi<any>(`/incidents${qs}`);
  const items = (data?.items || []).filter((inc: any) =>
    !search || inc.code?.toLowerCase().includes(search.toLowerCase()) || inc.title?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/20">
            <AlertTriangle className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-cyber-text">Security Incidents</h2>
            <p className="text-xs text-cyber-muted/60">{data?.total || 0} total incidents detected</p>
          </div>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyber-muted/40" />
            <input className="input-field pl-9 w-full sm:w-56" placeholder="Search incidents..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-cyber-muted/40" />
            <select className="input-field pl-9 w-44 appearance-none" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="">All Status</option>
              {['OPEN', 'INVESTIGATING', 'CONTAINED', 'RESOLVED', 'FALSE_POSITIVE'].map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="card overflow-x-auto animate-fade-in-up stagger-2">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[11px] text-cyber-muted/60 uppercase tracking-wider border-b border-cyber-border/30">
              <th className="text-left py-3 px-3 font-semibold">Code</th>
              <th className="text-left py-3 px-3 font-semibold">Title</th>
              <th className="text-left py-3 px-3 font-semibold">Classification</th>
              <th className="text-left py-3 px-3 font-semibold">Severity</th>
              <th className="text-left py-3 px-3 font-semibold">Status</th>
              <th className="text-right py-3 px-3 font-semibold">Risk</th>
              <th className="text-right py-3 px-3 font-semibold">Confidence</th>
              <th className="text-right py-3 px-3 font-semibold">Detected</th>
              <th className="text-right py-3 px-3 font-semibold"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((inc: any) => (
              <tr key={inc.id} className="border-b border-cyber-border/20 hover:bg-cyber-card/30 transition-colors group">
                <td className="py-3.5 px-3 font-mono text-xs text-cyber-accent font-medium">{inc.code}</td>
                <td className="py-3.5 px-3">
                  <Link to={`/incidents/${inc.id}`} className="font-medium text-cyber-text group-hover:text-cyber-accent transition-colors">{inc.title}</Link>
                </td>
                <td className="py-3.5 px-3 text-xs text-cyber-muted">{inc.classification}</td>
                <td className="py-3.5 px-3"><SeverityBadge severity={inc.severity} /></td>
                <td className="py-3.5 px-3"><StatusBadge status={inc.status} /></td>
                <td className="py-3.5 px-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <div className="w-14 h-1.5 bg-cyber-bg rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{
                        width: `${inc.riskScore}%`,
                        background: inc.riskScore >= 80 ? '#ef4444' : inc.riskScore >= 50 ? '#f97316' : inc.riskScore >= 25 ? '#eab308' : '#22c55e'
                      }} />
                    </div>
                    <span className="font-mono text-xs text-cyber-muted">{inc.riskScore}</span>
                  </div>
                </td>
                <td className="py-3.5 px-3 text-right text-xs">{(inc.confidence * 100).toFixed(0)}%</td>
                <td className="py-3.5 px-3 text-right text-xs text-cyber-muted">{new Date(inc.detectedAt).toLocaleString()}</td>
                <td className="py-3.5 px-3 text-right">
                  <Link to={`/incidents/${inc.id}`} className="opacity-0 group-hover:opacity-100 text-cyber-accent transition-opacity">
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
