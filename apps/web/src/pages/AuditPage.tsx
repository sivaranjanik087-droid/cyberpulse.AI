import React from 'react';
import { useApi } from '@/hooks/useApi';
import { Shield } from 'lucide-react';

function ResultBadge({ result }: { result: string }) {
  const colors: Record<string, string> = {
    SUCCESS: 'bg-green-500/15 text-green-400 border border-green-500/25',
    FAILURE: 'bg-red-500/15 text-red-400 border border-red-500/25',
    DENIED: 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/25',
  };
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${colors[result] || 'bg-gray-500/15 text-gray-400 border border-gray-500/25'}`}>{result}</span>;
}

export default function AuditPage() {
  const { data, loading } = useApi<any>('/audit');

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-cyber-accent/30 border-t-cyber-accent rounded-full animate-spin" />
        <p className="text-cyber-muted text-sm animate-pulse">Loading audit trail...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
            <Shield className="w-5 h-5 text-yellow-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-cyber-text">Audit Trail</h2>
            <p className="text-xs text-cyber-muted/60">Immutable compliance log</p>
          </div>
        </div>
      </div>

      {(!data?.items || data.items.length === 0) ? (
        <div className="card animate-fade-in-up stagger-1">
          <div className="text-center py-12 text-cyber-muted text-sm">No audit entries found</div>
        </div>
      ) : (
        <div className="card overflow-x-auto animate-fade-in-up stagger-1">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-cyber-muted/60 uppercase tracking-wider border-b border-cyber-border/30">
                <th className="text-left py-3.5 px-3 font-semibold">Timestamp</th>
                <th className="text-left py-3.5 px-3 font-semibold">Actor</th>
                <th className="text-left py-3.5 px-3 font-semibold">Action</th>
                <th className="text-left py-3.5 px-3 font-semibold">Resource</th>
                <th className="text-left py-3.5 px-3 font-semibold">Result</th>
                <th className="text-left py-3.5 px-3 font-semibold">IP</th>
              </tr>
            </thead>
            <tbody>
              {(data?.items || []).map((log: any) => (
                <tr key={log.id} className="border-b border-cyber-border/20 hover:bg-cyber-card/30 transition-colors">
                  <td className="py-3.5 px-3 font-mono text-xs text-cyber-muted">{new Date(log.timestamp).toLocaleString()}</td>
                  <td className="py-3.5 px-3 text-xs">{log.actorEmail || log.actorRole || 'System'}</td>
                  <td className="py-3.5 px-3 font-mono text-xs text-cyber-accent">{log.action}</td>
                  <td className="py-3.5 px-3 text-xs">{log.resourceType}{log.resourceId ? ` (${log.resourceId.slice(0, 8)}...)` : ''}</td>
                  <td className="py-3.5 px-3"><ResultBadge result={log.result} /></td>
                  <td className="py-3.5 px-3 font-mono text-xs text-cyber-muted">{log.ip || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
