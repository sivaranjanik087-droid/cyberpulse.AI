import React from 'react';
import { useApi } from '@/hooks/useApi';
import { Eye } from 'lucide-react';

function ReputationBadge({ reputation }: { reputation: string }) {
  const cls: Record<string, string> = {
    MALICIOUS: 'badge-critical',
    SUSPICIOUS: 'badge-high',
    CLEAN: 'badge-low',
    UNKNOWN: 'badge-info',
  };
  return <span className={cls[reputation] || 'badge-info'}>{reputation}</span>;
}

export default function ThreatIntelPage() {
  const { data, loading } = useApi<any>('/intel');
  const items = data?.items || [];

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-cyber-accent/30 border-t-cyber-accent rounded-full animate-spin" />
        <p className="text-cyber-muted text-sm animate-pulse">Loading threat intelligence...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20">
            <Eye className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-cyber-text">Threat Intelligence</h2>
            <p className="text-xs text-cyber-muted/60">IP reputation and threat enrichment</p>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="card animate-fade-in-up stagger-1">
          <div className="text-center py-12 text-cyber-muted text-sm">No threat intelligence data available</div>
        </div>
      ) : (
        <div className="card overflow-x-auto animate-fade-in-up stagger-1">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-cyber-muted/60 uppercase tracking-wider border-b border-cyber-border/30">
                <th className="text-left py-3.5 px-3 font-semibold">IP Address</th>
                <th className="text-left py-3.5 px-3 font-semibold">Reputation</th>
                <th className="text-left py-3.5 px-3 font-semibold">Country</th>
                <th className="text-left py-3.5 px-3 font-semibold">Categories</th>
                <th className="text-left py-3.5 px-3 font-semibold">Note</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r: any) => (
                <tr key={r.id} className="border-b border-cyber-border/20 hover:bg-cyber-card/30 transition-colors">
                  <td className="py-3.5 px-3 font-mono text-xs text-cyber-accent">{r.ip}</td>
                  <td className="py-3.5 px-3"><ReputationBadge reputation={r.reputation} /></td>
                  <td className="py-3.5 px-3 text-xs">{r.country || '-'}</td>
                  <td className="py-3.5 px-3 text-xs text-cyber-muted">{(() => { try { return JSON.parse(r.categories || '[]').join(', '); } catch { return '-'; } })()}</td>
                  <td className="py-3.5 px-3 text-xs text-cyber-muted">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
