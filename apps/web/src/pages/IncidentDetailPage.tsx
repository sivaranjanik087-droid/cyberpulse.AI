import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { useAuth } from '@/store/authStore';
import { ArrowLeft, Clock, Shield, Target, AlertTriangle, Swords, ChevronRight, Zap, Activity, CheckCircle } from 'lucide-react';

const RESPONSE_ACTIONS = [
  'TERMINATE_SESSION', 'LOCK_ACCOUNT', 'REQUIRE_MFA', 'REVOKE_TOKEN',
  'ISOLATE_DEVICE', 'NOTIFY_TEAM', 'CREATE_TICKET', 'ESCALATE_ADMIN',
];

const ACTION_ICONS: Record<string, string> = {
  TERMINATE_SESSION: '🔌', LOCK_ACCOUNT: '🔒', REQUIRE_MFA: '🔑', REVOKE_TOKEN: '🗑️',
  ISOLATE_DEVICE: '📡', NOTIFY_TEAM: '📢', CREATE_TICKET: '🎫', ESCALATE_ADMIN: '⬆️',
};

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
  return <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider ${colors[status] || 'bg-gray-500/15 text-gray-400 border border-gray-500/25'}`}>{status.replace('_', ' ')}</span>;
}

export default function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { data: incident, loading, refetch } = useApi<any>(id ? `/incidents/${id}` : null);
  const { data: actions } = useApi<any[]>(id ? `/response/actions?incidentId=${id}` : null);

  const executeResponse = async (type: string) => {
    if (!token || !incident) return;
    api.setTokens(token, '');
    await api.post('/response/execute', {
      incidentId: incident.id, type, targetEntity: `user:${incident.userId || 'unknown'}`,
    });
    refetch();
  };

  const updateStatus = async (status: string) => {
    if (!token || !id) return;
    api.setTokens(token, '');
    await api.patch(`/incidents/${id}/status`, { status });
    refetch();
  };

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-cyber-accent/30 border-t-cyber-accent rounded-full animate-spin" />
        <p className="text-cyber-muted text-sm">Loading incident details...</p>
      </div>
    </div>
  );

  if (!incident) return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-4">
        <p className="text-cyber-muted text-sm">Incident not found.</p>
        <button onClick={() => navigate(-1)} className="text-cyber-accent text-sm hover:underline">Go back</button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto animate-fade-in-up">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-cyber-muted hover:text-cyber-accent text-sm transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Incidents
      </button>

      {/* Header */}
      <div className={`card ${incident.riskScore >= 75 ? 'border-red-500/40 bg-gradient-to-r from-red-500/5 to-transparent' : incident.riskScore >= 50 ? 'border-orange-500/30 bg-gradient-to-r from-orange-500/5 to-transparent' : ''}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="font-mono text-xl text-cyber-accent font-bold">{incident.code}</span>
              <SeverityBadge severity={incident.severity} />
              <StatusBadge status={incident.status} />
            </div>
            <h2 className="text-2xl font-bold text-cyber-text mb-1">{incident.title}</h2>
            <p className="text-sm text-cyber-muted">{incident.classification}</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <div className={`text-4xl font-black ${incident.riskScore >= 75 ? 'text-red-400' : incident.riskScore >= 50 ? 'text-orange-400' : 'text-cyan-400'}`}>
                {Math.round(incident.riskScore)}
              </div>
              <div className="text-[10px] text-cyber-muted/60 uppercase tracking-wider mt-1">Risk Score</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-black text-cyber-accent">{(incident.confidence * 100).toFixed(0)}%</div>
              <div className="text-[10px] text-cyber-muted/60 uppercase tracking-wider mt-1">Confidence</div>
            </div>
          </div>
        </div>
        {incident.summary && <p className="text-sm text-cyber-text/80 mt-4 pt-4 border-t border-cyber-border/30">{incident.summary}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Timeline */}
        <div className="lg:col-span-3 card">
          <div className="flex items-center gap-2 mb-5">
            <div className="p-1.5 rounded-lg bg-cyan-500/10"><Clock className="w-4 h-4 text-cyan-400" /></div>
            <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Attack Timeline</h3>
          </div>
          <div className="relative pl-6 space-y-4">
            <div className="absolute left-[9px] top-3 bottom-3 w-px bg-gradient-to-b from-cyber-accent/50 via-cyber-accent/20 to-transparent" />
            {(incident.timeline || []).map((t: any, i: number) => (
              <div key={i} className="relative animate-fade-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className={`absolute -left-6 top-1.5 w-[18px] h-[18px] rounded-full flex items-center justify-center ${
                  t.severity === 'CRITICAL' ? 'bg-red-500/20 border-2 border-red-500' :
                  t.severity === 'HIGH' ? 'bg-orange-500/20 border-2 border-orange-500' :
                  'bg-cyber-accent/20 border-2 border-cyber-accent'
                }`}>
                  <div className={`w-2 h-2 rounded-full ${
                    t.severity === 'CRITICAL' ? 'bg-red-500' :
                    t.severity === 'HIGH' ? 'bg-orange-500' : 'bg-cyber-accent'
                  }`} />
                </div>
                <div className="p-3 bg-cyber-bg/50 rounded-lg border border-cyber-border/20 hover:border-cyber-accent/20 transition-colors">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-[11px] text-cyber-muted/60">{new Date(t.timestamp).toLocaleTimeString()}</span>
                    <SeverityBadge severity={t.severity} />
                  </div>
                  <div className="font-mono text-sm text-cyber-accent font-medium">{t.eventType}</div>
                  {t.description && <div className="text-xs text-cyber-muted/70 mt-1">{t.description}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-2 space-y-4">
          {/* AI Explanation */}
          {incident.explanation && (
            <div className="card border-cyber-accent/20 bg-gradient-to-br from-cyber-accent/5 to-transparent">
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 rounded-lg bg-cyber-accent/10"><Target className="w-4 h-4 text-cyber-accent" /></div>
                <h3 className="text-xs font-semibold text-cyber-accent uppercase tracking-wider">Explainable AI</h3>
              </div>
              <p className="text-sm text-cyber-text mb-3">{incident.explanation.headline}</p>
              <div className="space-y-2">
                {incident.explanation.whyFlagged?.map((f: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-xs p-2 bg-cyber-bg/50 rounded-lg border border-cyber-border/20">
                    <AlertTriangle className="w-3.5 h-3.5 mt-0.5 text-yellow-500 flex-shrink-0" />
                    <span className="text-cyber-muted">{f}</span>
                  </div>
                ))}
              </div>
              {incident.explanation.recommendedAction && (
                <div className="mt-4 p-3 bg-cyber-accent/10 rounded-lg border border-cyber-accent/20">
                  <div className="text-[10px] text-cyber-accent uppercase tracking-wider font-semibold mb-1">Recommended Action</div>
                  <p className="text-sm text-cyber-text">{incident.explanation.recommendedAction}</p>
                </div>
              )}
            </div>
          )}

          {/* Escalation Prediction */}
          {incident.prediction && (
            <div className="card">
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 rounded-lg bg-orange-500/10"><Shield className="w-4 h-4 text-orange-400" /></div>
                <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Escalation Prediction</h3>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div className="p-3 bg-cyber-bg/50 rounded-lg border border-cyber-border/20 text-center">
                  <div className="text-2xl font-bold text-cyber-accent">{Math.round(incident.riskScore)}</div>
                  <div className="text-[10px] text-cyber-muted/60 uppercase tracking-wider">Current Risk</div>
                </div>
                <div className="p-3 bg-cyber-bg/50 rounded-lg border border-orange-500/20 text-center">
                  <div className="text-2xl font-bold text-orange-400">{Math.round(incident.prediction.predictedRisk)}</div>
                  <div className="text-[10px] text-cyber-muted/60 uppercase tracking-wider">Predicted Risk</div>
                </div>
              </div>
              <p className="text-xs text-cyber-muted/70 leading-relaxed">{incident.prediction.narrative}</p>
            </div>
          )}

          {/* AI Interpretation */}
          {incident.aiInterpretation && (
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-1.5 rounded-lg bg-green-500/10"><Zap className="w-4 h-4 text-green-400" /></div>
                <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">AI Interpretation</h3>
              </div>
              <p className="text-sm text-cyber-text/80 leading-relaxed">{incident.aiInterpretation}</p>
            </div>
          )}
        </div>
      </div>

      {/* Response Actions */}
      <div className="card">
        <div className="flex items-center gap-2 mb-5">
          <div className="p-1.5 rounded-lg bg-red-500/10"><Swords className="w-4 h-4 text-red-400" /></div>
          <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Response Actions</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-5">
          {RESPONSE_ACTIONS.map(type => (
            <button key={type} onClick={() => executeResponse(type)}
              className="flex items-center gap-2 p-2.5 text-left bg-cyber-bg/50 border border-cyber-border/30 rounded-lg hover:border-cyber-accent/30 hover:bg-cyber-card/50 transition-all text-xs group">
              <span className="text-base">{ACTION_ICONS[type] || '⚡'}</span>
              <span className="text-cyber-muted group-hover:text-cyber-text transition-colors">{type.replace(/_/g, ' ')}</span>
            </button>
          ))}
        </div>
        {actions && actions.length > 0 && (
          <div className="space-y-2">
            {actions.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between p-3 bg-cyber-bg/50 rounded-lg border border-cyber-border/20">
                <div className="flex items-center gap-3">
                  <span className="text-base">{ACTION_ICONS[a.type] || '⚡'}</span>
                  <div>
                    <span className="font-mono text-xs text-cyber-accent">{a.type.replace(/_/g, ' ')}</span>
                    <span className="text-cyber-muted/60 ml-2 text-xs">→ {a.targetEntity}</span>
                  </div>
                </div>
                <span className={`badge ${a.status === 'EXECUTED' ? 'badge-low' : a.status === 'PENDING' ? 'badge-medium' : 'badge-info'}`}>{a.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Status Actions */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 rounded-lg bg-cyan-500/10"><Activity className="w-4 h-4 text-cyan-400" /></div>
          <h3 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Update Status</h3>
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => updateStatus('INVESTIGATING')} className="btn-secondary text-xs flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Investigating
          </button>
          <button onClick={() => updateStatus('CONTAINED')} className="btn-primary text-xs flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5" /> Contained
          </button>
          <button onClick={() => updateStatus('RESOLVED')} className="btn-secondary text-xs flex items-center gap-1.5 border-green-500/30 text-green-400 hover:bg-green-500/10">
            <CheckCircle className="w-3.5 h-3.5" /> Resolved
          </button>
          <button onClick={() => updateStatus('FALSE_POSITIVE')} className="btn-secondary text-xs text-cyber-muted/60">
            False Positive
          </button>
        </div>
      </div>
    </div>
  );
}
