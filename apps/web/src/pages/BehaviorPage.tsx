import React from 'react';
import { useApi } from '@/hooks/useApi';
import { BarChart3, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-lg px-3 py-2 shadow-xl border border-cyber-border/50">
      <p className="text-xs text-cyber-muted mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-xs font-medium" style={{ color: p.color }}>{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

export default function BehaviorPage() {
  const { data: anomalies, loading } = useApi<any>('/anomalies');
  const { data: trends } = useApi<any[]>('/analytics/event-trends?days=7');
  const { data: riskDist } = useApi<any[]>('/analytics/risk-distribution');

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-cyber-accent/30 border-t-cyber-accent rounded-full animate-spin" />
        <p className="text-cyber-muted text-sm animate-pulse">Loading behavior analytics...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20">
            <BarChart3 className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-cyber-text">Behavior Analytics</h2>
            <p className="text-xs text-cyber-muted/60">Statistical anomaly detection and behavioral profiling</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card animate-fade-in-up stagger-1">
          <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider mb-4">7-Day Event Trends</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={trends || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,45,61,0.5)" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={30} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="total" name="Total" stroke="#06b6d4" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="critical" name="Critical" stroke="#ef4444" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="card animate-fade-in-up stagger-2">
          <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider mb-4">Risk Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={riskDist || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,45,61,0.5)" vertical={false} />
              <XAxis dataKey="band" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={30} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Count" fill="#06b6d4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card animate-fade-in-up stagger-3">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 rounded-lg bg-orange-500/10">
            <AlertTriangle className="w-4 h-4 text-orange-400" />
          </div>
          <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Recent Anomalies</h3>
        </div>
        <div className="space-y-2">
          {(anomalies?.items || []).slice(0, 10).map((a: any) => (
            <div key={a.id} className="flex items-center justify-between p-3 bg-cyber-bg/50 rounded-lg border border-cyber-border/20 hover:border-cyber-accent/20 transition-all">
              <div className="flex items-center gap-3">
                <AlertTriangle className={`w-4 h-4 flex-shrink-0 ${a.score > 0.7 ? 'text-red-400' : a.score > 0.4 ? 'text-orange-400' : 'text-yellow-400'}`} />
                <div>
                  <span className="font-mono text-xs text-cyber-accent">{a.eventType}</span>
                  <span className="text-cyber-muted ml-2 text-xs">Score: {(a.score * 100).toFixed(0)}%</span>
                </div>
              </div>
              <span className="text-xs text-cyber-muted">{new Date(a.createdAt).toLocaleString()}</span>
            </div>
          ))}
          {(!anomalies?.items || anomalies.items.length === 0) && (
            <div className="text-center py-8 text-cyber-muted text-sm">No anomalies detected</div>
          )}
        </div>
      </div>
    </div>
  );
}
