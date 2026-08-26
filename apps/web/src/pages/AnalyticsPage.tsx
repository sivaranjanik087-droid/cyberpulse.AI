import React from 'react';
import { useApi } from '@/hooks/useApi';
import { BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function AnalyticsPage() {
  const { data: soc } = useApi<any>('/analytics/soc-metrics');
  const { data: ai } = useApi<any>('/analytics/ai-metrics');
  // Risk severity colors

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2"><BarChart3 className="w-5 h-5 text-cyber-accent" /><h2 className="text-lg font-bold">Analytics</h2></div>

      {/* SOC Metrics */}
      <div className="card">
        <h3 className="text-sm font-medium text-cyber-accent mb-4">SOC Metrics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="stat-card text-center"><div className="text-2xl font-bold text-cyber-accent">{soc?.mttdMinutes ?? 'N/A'}</div><div className="text-xs text-cyber-muted">MTTD (min)</div></div>
          <div className="stat-card text-center"><div className="text-2xl font-bold text-cyber-accent">{soc?.mttrMinutes ?? 'N/A'}</div><div className="text-xs text-cyber-muted">MTTR (min)</div></div>
          <div className="stat-card text-center"><div className="text-2xl font-bold text-cyber-accent">{soc?.containmentRate ?? 0}%</div><div className="text-xs text-cyber-muted">Containment Rate</div></div>
          <div className="stat-card text-center"><div className="text-2xl font-bold text-red-400">{soc?.criticalIncidentCount ?? 0}</div><div className="text-xs text-cyber-muted">Critical Incidents</div></div>
        </div>
        <div className="mt-2 text-[10px] text-cyber-muted italic">{soc?.evaluationLabel}</div>
      </div>

      {/* AI Metrics */}
      <div className="card">
        <h3 className="text-sm font-medium text-cyber-accent mb-4">AI Model Evaluation Metrics</h3>
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="stat-card text-center"><div className="text-2xl font-bold text-cyber-accent">{((ai?.precision || 0) * 100).toFixed(0)}%</div><div className="text-xs text-cyber-muted">Precision</div></div>
          <div className="stat-card text-center"><div className="text-2xl font-bold text-cyber-accent">{((ai?.recall || 0) * 100).toFixed(0)}%</div><div className="text-xs text-cyber-muted">Recall</div></div>
          <div className="stat-card text-center"><div className="text-2xl font-bold text-cyber-accent">{((ai?.f1 || 0) * 100).toFixed(0)}%</div><div className="text-xs text-cyber-muted">F1 Score</div></div>
        </div>
        {ai?.confidenceDistribution && (
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={ai.confidenceDistribution}>
              <XAxis dataKey="bucket" tick={{ fontSize: 9, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ background: '#1a2233', border: '1px solid #1e2d3d', borderRadius: 6, fontSize: 11 }} />
              <Bar dataKey="count" fill="#06b6d4" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
        <div className="mt-2 text-[10px] text-cyber-muted italic">{ai?.evaluationLabel}</div>
      </div>
    </div>
  );
}
