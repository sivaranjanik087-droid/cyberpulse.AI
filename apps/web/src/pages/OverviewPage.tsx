import React, { useEffect, useState, useRef } from 'react';
import { useApi } from '@/hooks/useApi';
import { Link } from 'react-router-dom';
import { AlertTriangle, Shield, Users, Monitor, Activity, Clock, Target, CheckCircle, TrendingUp, ArrowRight, Zap } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid } from 'recharts';

function AnimatedCounter({ value, duration = 1200 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<number | null>(null);
  useEffect(() => {
    const start = Date.now();
    const from = display;
    const tick = () => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (progress < 1) ref.current = requestAnimationFrame(tick);
    };
    ref.current = requestAnimationFrame(tick);
    return () => { if (ref.current) cancelAnimationFrame(ref.current); };
  }, [value, duration]);
  return <>{display}</>;
}

function SeverityBadge({ severity }: { severity: string }) {
  const cls: Record<string, string> = { CRITICAL: 'badge-critical', HIGH: 'badge-high', MEDIUM: 'badge-medium', LOW: 'badge-low', INFO: 'badge-info' };
  return <span className={cls[severity] || 'badge-info'}>{severity}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    OPEN: 'bg-red-500/15 text-red-400 border border-red-500/25',
    IN_PROGRESS: 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/25',
    RESOLVED: 'bg-green-500/15 text-green-400 border border-green-500/25',
    CONTAINED: 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/25',
  };
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${colors[status] || 'bg-gray-500/15 text-gray-400 border border-gray-500/25'}`}>{status.replace('_', ' ')}</span>;
}

function StatCard({ icon: Icon, label, value, color = 'text-cyber-accent', subtext, delay = 0 }: {
  icon: any; label: string; value: number | string; color?: string; subtext?: string; delay?: number;
}) {
  return (
    <div className={`stat-card animate-fade-in-up stagger-${delay}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-cyber-muted text-xs font-medium uppercase tracking-wider">
          <div className={`p-1.5 rounded-lg bg-opacity-10`} style={{ backgroundColor: 'rgba(6,182,212,0.1)' }}>
            <Icon className="w-3.5 h-3.5 text-cyber-accent" />
          </div>
          {label}
        </div>
      </div>
      <div className={`text-3xl font-bold ${color} mt-2`}>
        {typeof value === 'number' ? <AnimatedCounter value={value} /> : value}
      </div>
      {subtext && <div className="text-[11px] text-cyber-muted/60 mt-1">{subtext}</div>}
    </div>
  );
}

const PIE_COLORS = ['#22c55e', '#eab308', '#f97316', '#ef4444'];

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

export default function OverviewPage() {
  const { data: metrics, loading: mLoading } = useApi<any>('/analytics/dashboard');
  const { data: summary } = useApi<any>('/analytics/ai-summary');
  const { data: topRisky } = useApi<any[]>('/analytics/top-risky');
  const { data: incidents } = useApi<any>('/incidents?pageSize=5');
  const { data: riskDist } = useApi<any[]>('/analytics/risk-distribution');
  const { data: trends } = useApi<any[]>('/analytics/event-trends?days=1');
  const { data: socMetrics } = useApi<any>('/analytics/soc-metrics');

  if (mLoading) return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-cyber-accent/30 border-t-cyber-accent rounded-full animate-spin" />
        <p className="text-cyber-muted text-sm animate-pulse">Loading threat intelligence...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Threat Level Banner */}
      <div className={`card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in-up ${
        metrics?.threatLevel === 'CRITICAL' ? 'border-red-500/40 bg-gradient-to-r from-red-500/5 to-transparent' :
        metrics?.threatLevel === 'HIGH' ? 'border-orange-500/40 bg-gradient-to-r from-orange-500/5 to-transparent' :
        metrics?.threatLevel === 'ELEVATED' ? 'border-yellow-500/40 bg-gradient-to-r from-yellow-500/5 to-transparent' :
        'border-cyber-accent/20 bg-gradient-to-r from-cyber-accent/5 to-transparent'
      }`}>
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyber-accent to-cyan-500 flex items-center justify-center shadow-lg shadow-cyber-accent/20">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center border-2 border-cyber-card">
              <CheckCircle className="w-3 h-3 text-white" />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-cyber-text tracking-tight">CYBERPULSE AI</h2>
            <p className="text-cyber-muted text-sm mt-0.5">Real-Time Behavioral Cyber Defense &amp; Autonomous Incident Response</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-[10px] text-cyber-muted uppercase tracking-widest mb-1">Threat Level</div>
            <div className={`text-3xl font-black tracking-tight ${
              metrics?.threatLevel === 'CRITICAL' ? 'text-red-400' :
              metrics?.threatLevel === 'HIGH' ? 'text-orange-400' :
              metrics?.threatLevel === 'ELEVATED' ? 'text-yellow-400' : 'text-green-400'
            }`}>{metrics?.threatLevel || 'NORMAL'}</div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <StatCard icon={AlertTriangle} label="Active Incidents" value={metrics?.activeIncidents || 0} color={metrics?.activeIncidents > 0 ? 'text-orange-400' : 'text-green-400'} delay={1} subtext={`${metrics?.totalIncidents || 0} total`} />
        <StatCard icon={Zap} label="Critical" value={metrics?.criticalIncidents || 0} color={metrics?.criticalIncidents > 0 ? 'text-red-400' : 'text-green-400'} delay={2} subtext="Immediate attention" />
        <StatCard icon={Users} label="Suspicious Users" value={metrics?.suspiciousUsers || 0} color="text-yellow-400" delay={3} subtext="Behavioral anomalies" />
        <StatCard icon={Monitor} label="Suspicious Devices" value={metrics?.suspiciousDevices || 0} color="text-yellow-400" delay={4} subtext="Compromised endpoints" />
        <StatCard icon={Activity} label="Events / Min" value={metrics?.eventsPerMinute || 0} color="text-cyber-accent" delay={5} subtext="Real-time stream" />
        <StatCard icon={Target} label="Avg Risk Score" value={Math.round(metrics?.avgRiskScore || 0)} color={metrics?.avgRiskScore > 50 ? 'text-orange-400' : 'text-green-400'} delay={6} subtext="0-100 scale" />
        <StatCard icon={Clock} label="MTTD" value={metrics?.mttdMinutes ? `${metrics?.mttdMinutes}m` : 'N/A'} color="text-cyan-400" delay={7} subtext="Mean time to detect" />
        <StatCard icon={CheckCircle} label="Auto-Contained" value={metrics?.incidentsContained || 0} color="text-green-400" delay={8} subtext="AI responded" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Risk Distribution */}
        <div className="card animate-fade-in-up stagger-3">
          <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider mb-4">Risk Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={riskDist || []} dataKey="count" nameKey="band" cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} strokeWidth={0}>
                {(riskDist || []).map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % 4]} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 text-xs text-cyber-muted">
            {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((b, i) => (
              <div key={b} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm" style={{ background: PIE_COLORS[i] }} />
                <span>{b}: {riskDist?.find((r: any) => r.band === b)?.count || 0}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Event Trends */}
        <div className="card lg:col-span-2 animate-fade-in-up stagger-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">24-Hour Event Activity</h3>
            <div className="flex items-center gap-1 text-[10px] text-cyber-muted/60">
              <TrendingUp className="w-3 h-3" /> Live
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={trends || []} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,45,61,0.5)" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={30} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="total" name="Total" fill="#06b6d4" radius={[4, 4, 0, 0]} opacity={0.7} />
              <Bar dataKey="critical" name="Critical" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* AI Summary + Top Risky Entities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card animate-fade-in-up stagger-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-lg bg-cyber-accent/10">
              <Zap className="w-4 h-4 text-cyber-accent" />
            </div>
            <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">AI Security Summary</h3>
          </div>
          <p className="text-sm text-cyber-text/90 leading-relaxed mb-4">{summary?.narrative || 'Analyzing system state...'}</p>
          <div className="space-y-2">
            {summary?.highlights?.map((h: string, i: number) => (
              <div key={i} className="flex items-start gap-2.5 text-xs text-cyber-muted p-2 rounded-lg bg-cyber-bg/50 border border-cyber-border/30">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 text-yellow-500 flex-shrink-0" />
                <span>{h}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card animate-fade-in-up stagger-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-orange-500/10">
                <Target className="w-4 h-4 text-orange-400" />
              </div>
              <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Top Risky Entities</h3>
            </div>
            <Link to="/users" className="text-[10px] text-cyber-accent hover:text-cyber-accent/80 flex items-center gap-1 transition-colors">
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {(topRisky || []).slice(0, 5).map((entity: any, i: number) => (
              <div key={entity.id} className={`flex items-center justify-between p-3 bg-cyber-bg/40 rounded-lg border border-cyber-border/30 hover:border-cyber-accent/20 transition-all stagger-${i + 1} animate-fade-in-up`}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-cyber-card flex items-center justify-center text-[10px] font-bold text-cyber-muted">
                    #{i + 1}
                  </div>
                  <div>
                    <span className="text-sm font-medium text-cyber-text">{entity.label}</span>
                    <div className="text-[11px] text-cyber-muted/60 mt-0.5">{entity.kind} &middot; {entity.subtitle}</div>
                  </div>
                </div>
                <SeverityBadge severity={entity.band} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SOC Metrics */}
      {socMetrics && (
        <div className="card animate-fade-in-up stagger-7">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-lg bg-green-500/10">
              <Activity className="w-4 h-4 text-green-400" />
            </div>
            <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">SOC Performance Metrics</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Alert Triage Rate', value: `${socMetrics.alertTriageRate || 0}%`, color: 'text-cyan-400' },
              { label: 'Auto-Response Rate', value: `${socMetrics.autoResponseRate || 0}%`, color: 'text-green-400' },
              { label: 'False Positive Rate', value: `${socMetrics.falsePositiveRate || 0}%`, color: 'text-yellow-400' },
              { label: 'Mean Time to Respond', value: `${socMetrics.mttrMinutes || 0}m`, color: 'text-cyan-400' },
            ].map((m, i) => (
              <div key={i} className="p-3 rounded-lg bg-cyber-bg/40 border border-cyber-border/30 text-center">
                <div className={`text-2xl font-bold ${m.color}`}>{m.value}</div>
                <div className="text-[11px] text-cyber-muted/60 mt-1">{m.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Incidents */}
      <div className="card animate-fade-in-up stagger-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-red-500/10">
              <AlertTriangle className="w-4 h-4 text-red-400" />
            </div>
            <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Recent Incidents</h3>
          </div>
          <Link to="/incidents" className="text-[10px] text-cyber-accent hover:text-cyber-accent/80 flex items-center gap-1 transition-colors">
            View All <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-cyber-muted/60 uppercase tracking-wider border-b border-cyber-border/30">
                <th className="text-left py-3 px-2 font-semibold">Code</th>
                <th className="text-left py-3 px-2 font-semibold">Title</th>
                <th className="text-left py-3 px-2 font-semibold">Severity</th>
                <th className="text-left py-3 px-2 font-semibold">Status</th>
                <th className="text-right py-3 px-2 font-semibold">Risk Score</th>
              </tr>
            </thead>
            <tbody>
              {(incidents?.items || []).map((inc: any) => (
                <tr key={inc.id} className="border-b border-cyber-border/20 hover:bg-cyber-card/30 transition-colors">
                  <td className="py-3 px-2 font-mono text-xs text-cyber-accent font-medium">{inc.code}</td>
                  <td className="py-3 px-2 font-medium text-cyber-text">{inc.title}</td>
                  <td className="py-3 px-2"><SeverityBadge severity={inc.severity} /></td>
                  <td className="py-3 px-2"><StatusBadge status={inc.status} /></td>
                  <td className="py-3 px-2 text-right">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-cyber-bg rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-1000" style={{
                          width: `${inc.riskScore}%`,
                          background: inc.riskScore >= 80 ? '#ef4444' : inc.riskScore >= 50 ? '#f97316' : inc.riskScore >= 25 ? '#eab308' : '#22c55e'
                        }} />
                      </div>
                      <span className="font-mono text-xs text-cyber-muted">{inc.riskScore}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
