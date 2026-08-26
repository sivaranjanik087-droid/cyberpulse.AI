import React, { useState, useEffect, useRef } from 'react';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAuth } from '@/store/authStore';
import { Beaker, Play, Square, AlertTriangle, Shield, Zap, Clock, Target, ChevronRight, Terminal } from 'lucide-react';

const SCENARIO_ICONS: Record<string, string> = {
  BRUTE_FORCE_ACCOUNT_COMPROMISE: '🔐',
  COMPROMISED_DEVICE: '💻',
  PRIVILEGE_ESCALATION: '⬆️',
  INSIDER_ABUSE: '🕵️',
  DATA_EXFILTRATION: '📤',
  MULTI_STAGE_ATTACK: '🎭',
};

export default function SimulationPage() {
  const { token } = useAuth();
  const { data: scenarios } = useApi<any[]>('/simulation/scenarios');
  const { data: status, refetch: refetchStatus } = useApi<any>('/simulation/status');
  const [selected, setSelected] = useState<string>('');
  const [logs, setLogs] = useState<string[]>([]);
  const [incident, setIncident] = useState<any>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logEndRef.current) logEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const handler = (data: any) => {
      setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${data.message || ''}`]);
      if (data.state === 'COMPLETED') refetchStatus();
    };
    socket.on('simulation:progress', handler);
    const incidentHandler = (data: any) => {
      setIncident(data);
      setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ⚠️ INCIDENT CREATED: ${data.code} — Risk: ${data.riskScore}/100 — ${data.classification}`]);
    };
    socket.on('incident:created', incidentHandler);
    return () => { socket.off('simulation:progress', handler); socket.off('incident:created', incidentHandler); };
  }, []);

  const start = async (scenarioId: string) => {
    if (!token) return;
    api.setTokens(token, '');
    setLogs([`[${new Date().toLocaleTimeString()}] Initializing ${scenarioId} simulation...`]);
    setIncident(null);
    try {
      await api.post(`/simulation/start/${scenarioId}`);
      setSelected(scenarioId);
      refetchStatus();
    } catch (e: any) {
      setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] Error: ${e.message}`]);
    }
  };

  const stop = async () => {
    if (!token) return;
    api.setTokens(token, '');
    await api.post('/simulation/stop');
    refetchStatus();
  };

  const isRunning = status?.state === 'RUNNING';
  const progress = status?.totalStages ? ((status.stageIndex + 1) / status.totalStages) * 100 : 0;

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyber-accent/10 border border-cyber-accent/20">
            <Beaker className="w-5 h-5 text-cyber-accent" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-cyber-text">Attack Simulation Lab</h2>
            <p className="text-xs text-cyber-muted/60">Run realistic attack scenarios to test detection and response</p>
          </div>
        </div>
        {isRunning && (
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-cyber-accent/10 border border-cyber-accent/20 animate-pulse-glow">
            <div className="w-2.5 h-2.5 rounded-full bg-cyber-accent animate-pulse" />
            <span className="text-sm font-medium text-cyber-accent">
              Running: Stage {(status?.stageIndex || 0) + 1}/{status?.totalStages || 0}
            </span>
          </div>
        )}
      </div>

      {/* Scenario Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {(scenarios || []).map((s: any, i: number) => (
          <div key={s.id}
            className={`card cursor-pointer transition-all duration-300 hover:scale-[1.02] ${
              selected === s.id
                ? 'border-cyber-accent/60 bg-gradient-to-br from-cyber-accent/5 to-transparent shadow-lg shadow-cyber-accent/10'
                : 'hover:border-cyber-accent/30'
            } ${isRunning ? 'pointer-events-none opacity-60' : ''}`}
            onClick={() => !isRunning && setSelected(s.id)}>
            <div className="flex items-start gap-3">
              <div className="text-2xl">{SCENARIO_ICONS[s.id] || '⚡'}</div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm text-cyber-text mb-1">{s.name}</h3>
                <p className="text-xs text-cyber-muted/70 line-clamp-2 leading-relaxed">{s.description}</p>
              </div>
            </div>
            <div className="flex items-center justify-between mt-4 pt-3 border-t border-cyber-border/30">
              <div className="flex items-center gap-3 text-[11px] text-cyber-muted">
                <span className="flex items-center gap-1"><Zap className="w-3 h-3" /> {s.stageCount} stages</span>
                <span className="flex items-center gap-1"><Target className="w-3 h-3" /> {s.expectedClassification}</span>
              </div>
              {selected === s.id && <ChevronRight className="w-4 h-4 text-cyber-accent" />}
            </div>
          </div>
        ))}
      </div>

      {/* Controls + Progress */}
      <div className="card animate-fade-in-up stagger-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <button disabled={!selected || isRunning} onClick={() => selected && start(selected)}
              className="btn-primary flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
              <Play className="w-4 h-4" /> Launch Simulation
            </button>
            <button disabled={!isRunning} onClick={stop}
              className="btn-danger flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
              <Square className="w-4 h-4" /> Terminate
            </button>
          </div>
          {isRunning && (
            <div className="flex-1 w-full sm:w-auto">
              <div className="h-2 bg-cyber-bg rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyber-accent to-cyan-400 rounded-full transition-all duration-1000" style={{ width: `${progress}%` }} />
              </div>
              <div className="text-[10px] text-cyber-muted/50 mt-1 text-right">{Math.round(progress)}% complete</div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Attack Story Visualization */}
        {incident && (
          <div className="lg:col-span-2 card border-red-500/40 bg-gradient-to-br from-red-500/5 to-transparent animate-fade-in-up">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 rounded-lg bg-red-500/15">
                <AlertTriangle className="w-4 h-4 text-red-400" />
              </div>
              <h3 className="text-sm font-semibold text-red-400">INCIDENT DETECTED</h3>
            </div>
            <div className="space-y-3 mb-4">
              <div className="p-3 bg-cyber-bg/50 rounded-lg border border-cyber-border/30">
                <div className="text-[10px] text-cyber-muted uppercase tracking-wider mb-1">Incident Code</div>
                <div className="font-mono text-lg text-cyber-accent font-bold">{incident.code}</div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-cyber-bg/50 rounded-lg border border-cyber-border/30">
                  <div className="text-[10px] text-cyber-muted uppercase tracking-wider mb-1">Risk Score</div>
                  <div className={`text-2xl font-bold ${incident.riskScore >= 75 ? 'text-red-400' : incident.riskScore >= 50 ? 'text-orange-400' : 'text-yellow-400'}`}>
                    {incident.riskScore}
                  </div>
                </div>
                <div className="p-3 bg-cyber-bg/50 rounded-lg border border-cyber-border/30">
                  <div className="text-[10px] text-cyber-muted uppercase tracking-wider mb-1">Classification</div>
                  <div className="text-sm font-medium text-cyber-text">{incident.classification}</div>
                </div>
              </div>
            </div>
            {incident.timeline && (
              <div>
                <h4 className="text-xs font-semibold text-cyber-muted uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Attack Timeline
                </h4>
                <div className="relative pl-4 space-y-3">
                  <div className="absolute left-[5px] top-2 bottom-2 w-px bg-cyber-border/30" />
                  {incident.timeline.map((t: any, i: number) => (
                    <div key={i} className="relative flex items-start gap-3">
                      <div className="absolute -left-4 top-1 w-2.5 h-2.5 rounded-full bg-cyber-bg border-2 border-cyber-accent" />
                      <div>
                        <div className="font-mono text-[10px] text-cyber-muted/60">{new Date(t.timestamp).toLocaleTimeString()}</div>
                        <div className="text-xs text-cyber-accent font-medium">{t.eventType}</div>
                        <div className="text-[10px] text-cyber-muted/50">{t.severity}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {incident.aiInterpretation && (
              <div className="mt-4 p-3 bg-cyber-bg/50 rounded-lg border border-cyber-accent/20">
                <div className="flex items-center gap-1.5 text-xs text-cyber-accent font-medium mb-2">
                  <Target className="w-3.5 h-3.5" /> AI Interpretation
                </div>
                <p className="text-xs text-cyber-text/80 leading-relaxed">{incident.aiInterpretation}</p>
              </div>
            )}
          </div>
        )}

        {/* Simulation Log */}
        <div className={`${incident ? 'lg:col-span-3' : 'lg:col-span-5'} card animate-fade-in-up stagger-4`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-cyber-accent/10">
                <Terminal className="w-4 h-4 text-cyber-accent" />
              </div>
              <h3 className="text-sm font-semibold text-cyber-muted uppercase tracking-wider">Execution Log</h3>
            </div>
            {logs.length > 0 && (
              <span className="text-[10px] text-cyber-muted/40 font-mono">{logs.length} entries</span>
            )}
          </div>
          <div className="bg-cyber-bg/80 rounded-xl p-4 h-[400px] overflow-y-auto font-mono text-xs space-y-1 border border-cyber-border/20">
            {logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-cyber-muted/40">
                <Terminal className="w-8 h-8 mb-2" />
                <p>Select a scenario and click Launch Simulation</p>
              </div>
            ) : (
              logs.map((l, i) => (
                <div key={i} className={`flex items-start gap-2 ${
                  l.includes('INCIDENT') ? 'text-red-400 font-semibold' :
                  l.includes('Error') ? 'text-red-400' :
                  l.includes('COMPLETED') ? 'text-green-400' :
                  'text-cyber-muted/70'
                }`}>
                  <span className="select-none text-cyber-muted/30 w-4 text-right">{String(i + 1).padStart(2, '0')}</span>
                  <span>{l}</span>
                </div>
              ))
            )}
            <div ref={logEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
}
