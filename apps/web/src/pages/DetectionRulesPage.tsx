import React from 'react';
import { useApi } from '@/hooks/useApi';
import { FileCode } from 'lucide-react';

export default function DetectionRulesPage() {
  const { data, loading } = useApi<any>('/correlation/rules');
  const rules = data?.builtIn || [];

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-cyber-accent/30 border-t-cyber-accent rounded-full animate-spin" />
        <p className="text-cyber-muted text-sm animate-pulse">Loading detection rules...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20">
            <FileCode className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-cyber-text">Detection Rules</h2>
            <p className="text-xs text-cyber-muted/60">Correlation patterns and sequences</p>
          </div>
        </div>
      </div>

      {rules.length === 0 ? (
        <div className="card animate-fade-in-up stagger-1">
          <div className="text-center py-12 text-cyber-muted text-sm">No detection rules configured</div>
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map((r: any, i: number) => (
            <div key={r.id} className={`card animate-fade-in-up stagger-${Math.min(i + 1, 8)}`}>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-medium text-sm text-cyber-text">{r.name}</h3>
                  <p className="text-xs text-cyber-muted mt-1">{r.description}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-purple-500/10 text-purple-400 border border-purple-500/25">{r.classification}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {r.sequence.map((s: string, idx: number) => (
                  <React.Fragment key={idx}>
                    <span className="font-mono text-xs bg-cyber-bg/80 px-2.5 py-1 rounded-lg text-cyber-accent border border-cyber-border/30">{s}</span>
                    {idx < r.sequence.length - 1 && <span className="text-cyber-muted text-xs">→</span>}
                  </React.Fragment>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-4 text-xs text-cyber-muted">
                <span>Window: <span className="font-mono text-cyber-text">{r.windowSec}s</span></span>
                <span>Min events: <span className="font-mono text-cyber-text">{r.minCount}</span></span>
                {r.timeBased && <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/25">Time-Based</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
