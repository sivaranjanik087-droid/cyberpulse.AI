import React from 'react';
import { useApi } from '@/hooks/useApi';
import { Swords } from 'lucide-react';

function ActionStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    EXECUTED: 'bg-green-500/15 text-green-400 border border-green-500/25',
    PENDING_APPROVAL: 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/25',
    FAILED: 'bg-red-500/15 text-red-400 border border-red-500/25',
    QUEUED: 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/25',
  };
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${colors[status] || 'bg-gray-500/15 text-gray-400 border border-gray-500/25'}`}>{status.replace('_', ' ')}</span>;
}

function PolicyBadge({ enabled }: { enabled: boolean }) {
  return enabled
    ? <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-green-500/15 text-green-400 border border-green-500/25">Active</span>
    : <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-gray-500/15 text-gray-400 border border-gray-500/25">Disabled</span>;
}

export default function ResponseCenterPage() {
  const { data: actions, loading } = useApi<any>('/response/actions');
  const { data: policies } = useApi<any>('/response/policies');
  const actionList = actions || [];
  const policyList = policies || [];

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-cyber-accent/30 border-t-cyber-accent rounded-full animate-spin" />
        <p className="text-cyber-muted text-sm animate-pulse">Loading response center...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/20">
            <Swords className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-cyber-text">Response Center</h2>
            <p className="text-xs text-cyber-muted/60">Automated response actions and policies</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card animate-fade-in-up stagger-1">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-lg bg-red-500/10">
              <Swords className="w-4 h-4 text-red-400" />
            </div>
            <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Recent Response Actions</h3>
          </div>
          <div className="space-y-2">
            {actionList.slice(0, 15).map((a: any) => (
              <div key={a.id} className="flex items-center justify-between p-3 bg-cyber-bg/50 rounded-lg border border-cyber-border/20 hover:border-cyber-accent/20 transition-all">
                <div>
                  <span className="font-mono text-xs text-cyber-accent">{a.type.replace(/_/g, ' ')}</span>
                  <span className="text-cyber-muted ml-2 text-xs">{a.targetEntity}</span>
                </div>
                <ActionStatusBadge status={a.status} />
              </div>
            ))}
            {actionList.length === 0 && (
              <div className="text-center py-8 text-cyber-muted text-sm">No response actions recorded</div>
            )}
          </div>
        </div>

        <div className="card animate-fade-in-up stagger-2">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-lg bg-purple-500/10">
              <Swords className="w-4 h-4 text-purple-400" />
            </div>
            <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Response Policies</h3>
          </div>
          <div className="space-y-2">
            {policyList.map((p: any) => (
              <div key={p.id} className="p-3 bg-cyber-bg/50 rounded-lg border border-cyber-border/20 hover:border-cyber-accent/20 transition-all">
                <div className="font-medium text-xs text-cyber-text">{p.name}</div>
                <div className="text-xs text-cyber-muted mt-1">{p.description}</div>
                <div className="flex gap-2 mt-2">
                  <PolicyBadge enabled={p.enabled} />
                  {p.requireApproval && <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-yellow-500/15 text-yellow-400 border border-yellow-500/25">Requires Approval</span>}
                </div>
              </div>
            ))}
            {policyList.length === 0 && (
              <div className="text-center py-8 text-cyber-muted text-sm">No response policies configured</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
