import React from 'react';
import { useApi } from '@/hooks/useApi';
import { Monitor } from 'lucide-react';

function DeviceStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    MANAGED: 'bg-green-500/15 text-green-400 border border-green-500/25',
    ISOLATED: 'bg-red-500/15 text-red-400 border border-red-500/25',
    UNMANAGED: 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/25',
  };
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${colors[status] || 'bg-gray-500/15 text-gray-400 border border-gray-500/25'}`}>{status}</span>;
}

export default function DevicesPage() {
  const { data, loading } = useApi<any>('/devices');

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-cyber-accent/30 border-t-cyber-accent rounded-full animate-spin" />
        <p className="text-cyber-muted text-sm animate-pulse">Loading device management...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-green-500/10 border border-green-500/20">
            <Monitor className="w-5 h-5 text-green-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-cyber-text">Device Management</h2>
            <p className="text-xs text-cyber-muted/60">{data?.total || 0} managed endpoints</p>
          </div>
        </div>
      </div>

      {(!data?.items || data.items.length === 0) ? (
        <div className="card animate-fade-in-up stagger-1">
          <div className="text-center py-12 text-cyber-muted text-sm">No devices registered</div>
        </div>
      ) : (
        <div className="card overflow-x-auto animate-fade-in-up stagger-1">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-cyber-muted/60 uppercase tracking-wider border-b border-cyber-border/30">
                <th className="text-left py-3.5 px-3 font-semibold">Device</th>
                <th className="text-left py-3.5 px-3 font-semibold">OS</th>
                <th className="text-left py-3.5 px-3 font-semibold">Status</th>
                <th className="text-right py-3.5 px-3 font-semibold">Risk Score</th>
                <th className="text-right py-3.5 px-3 font-semibold">Anomalies</th>
                <th className="text-right py-3.5 px-3 font-semibold">Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {(data?.items || []).map((d: any) => (
                <tr key={d.id} className="border-b border-cyber-border/20 hover:bg-cyber-card/30 transition-colors">
                  <td className="py-3.5 px-3 font-mono text-xs text-cyber-accent">{d.name}</td>
                  <td className="py-3.5 px-3 text-xs">{d.os || '-'}</td>
                  <td className="py-3.5 px-3"><DeviceStatusBadge status={d.status} /></td>
                  <td className="py-3.5 px-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-cyber-bg rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{
                          width: `${d.riskScore}%`,
                          background: d.riskScore >= 80 ? '#ef4444' : d.riskScore >= 50 ? '#f97316' : d.riskScore >= 25 ? '#eab308' : '#22c55e'
                        }} />
                      </div>
                      <span className="font-mono text-xs text-cyber-muted">{Math.round(d.riskScore)}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-right text-xs">{d.anomalyCount}</td>
                  <td className="py-3.5 px-3 text-right text-xs text-cyber-muted">{d.lastSeenAt ? new Date(d.lastSeenAt).toLocaleString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
