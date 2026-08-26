import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventBusService } from '../event-bus/event-bus.service';
import { EventsService } from '../events/events.service';
import { AnomalyDetectionService } from '../anomaly/anomaly.service';
import { CorrelationEngine } from '../correlation/correlation.service';
import { RiskEngine } from '../risk/risk.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../audit/audit.service';
import { SCENARIOS } from '@cyberpulse/shared';
import {
  SimulationScenario,
  SimulationState,
  Severity,
  NotificationCategory,
  ResponseActionType,
  WS_EVENTS,
} from '@cyberpulse/shared';
import { ResponseService } from '../response/response.service';

interface ActiveSimulation {
  id: string;
  scenario: SimulationScenario;
  state: SimulationState;
  stageIndex: number;
  timers: NodeJS.Timeout[];
  incidentId: string | null;
  organizationId: string;
  userId: string;
}

@Injectable()
export class SimulationService {
  private active = new Map<string, ActiveSimulation>();

  constructor(
    private prisma: PrismaService,
    private eventBus: EventBusService,
    private eventsService: EventsService,
    private anomalyService: AnomalyDetectionService,
    private correlationEngine: CorrelationEngine,
    private riskEngine: RiskEngine,
    private responseService: ResponseService,
    private notificationsService: NotificationsService,
    private auditService: AuditService,
  ) {}

  getScenarios() {
    return SCENARIOS.map(s => ({
      id: s.id,
      name: s.name,
      description: s.description,
      expectedClassification: s.expectedClassification,
      stageCount: s.stages.length,
    }));
  }

  async start(scenarioId: SimulationScenario, organizationId: string, userId: string) {
    const existing = this.active.get(organizationId);
    if (existing && existing.state === SimulationState.RUNNING) {
      return { error: 'A simulation is already running' };
    }

    const scenario = SCENARIOS.find(s => s.id === scenarioId);
    if (!scenario) return { error: 'Unknown scenario' };

    const sim = await this.prisma.simulationRun.create({
      data: {
        scenario: scenarioId,
        organizationId,
        userId,
        state: SimulationState.RUNNING,
        startedAt: new Date(),
      },
    });

    const activeSim: ActiveSimulation = {
      id: sim.id,
      scenario: scenarioId,
      state: SimulationState.RUNNING,
      stageIndex: 0,
      timers: [],
      incidentId: null,
      organizationId,
      userId,
    };
    this.active.set(organizationId, activeSim);

    await this.auditService.log({
      organizationId,
      actorUserId: userId,
      action: 'SIMULATION_START',
      resourceType: 'Simulation',
      resourceId: sim.id,
      metadata: { scenario: scenarioId },
    });

    this.eventBus.emit({
      type: WS_EVENTS.SIMULATION_PROGRESS,
      organizationId,
      payload: {
        simulationId: sim.id,
        scenario: scenarioId,
        state: SimulationState.RUNNING,
        stageIndex: 0,
        totalStages: scenario.stages.length,
        stageLabel: scenario.stages[0]?.label || '',
        incidentCode: null,
        message: `Simulation started: ${scenario.name}`,
      },
    });

    this.runStages(activeSim, scenario);
    return { simulationId: sim.id, scenario: scenarioId, state: SimulationState.RUNNING };
  }

  pause(organizationId: string) {
    const sim = this.active.get(organizationId);
    if (!sim || sim.state !== SimulationState.RUNNING) return { error: 'No active simulation' };
    sim.state = SimulationState.PAUSED;
    sim.timers.forEach(t => clearTimeout(t));
    sim.timers = [];
    this.prisma.simulationRun.update({ where: { id: sim.id }, data: { state: SimulationState.PAUSED } });
    this.emitProgress(sim, 'Simulation paused');
    return { ok: true };
  }

  stop(organizationId: string) {
    const sim = this.active.get(organizationId);
    if (!sim) return { error: 'No active simulation' };
    sim.state = SimulationState.STOPPED;
    sim.timers.forEach(t => clearTimeout(t));
    sim.timers = [];
    this.prisma.simulationRun.update({ where: { id: sim.id }, data: { state: SimulationState.STOPPED, completedAt: new Date() } });
    this.emitProgress(sim, 'Simulation stopped');
    this.active.delete(organizationId);
    return { ok: true };
  }

  getStatus(organizationId: string) {
    const sim = this.active.get(organizationId);
    if (!sim) return { state: SimulationState.IDLE, scenario: null };
    const scenario = SCENARIOS.find(s => s.id === sim.scenario);
    return {
      simulationId: sim.id,
      scenario: sim.scenario,
      state: sim.state,
      stageIndex: sim.stageIndex,
      totalStages: scenario?.stages.length || 0,
      incidentId: sim.incidentId,
    };
  }

  private async runStages(sim: ActiveSimulation, scenario: typeof SCENARIOS[number]) {
    try {
    for (let i = 0; i < scenario.stages.length; i++) {
      if (sim.state !== SimulationState.RUNNING) return;

      sim.stageIndex = i;
      const stage = scenario.stages[i];

      this.emitProgress(sim, `Stage ${i + 1}/${scenario.stages.length}: ${stage.label} - ${stage.description}`);

      const events = this.generateStageEvents(scenario.id, i, sim.organizationId, sim.userId);
      for (const evt of events) {
        if (sim.state !== SimulationState.RUNNING) return;
        try {
          const created = await this.eventsService.ingest(evt);
          const parsedMeta = created.metadata ? JSON.parse(created.metadata) : undefined;

          let anomalyResult = { score: 0 };
          try {
            anomalyResult = await this.anomalyService.analyze({
              ...created,
              userId: created.userId ?? null,
              deviceId: created.deviceId ?? null,
              metadata: parsedMeta,
            });
          } catch (e: any) {
            console.error('[Sim] Anomaly detection error:', e?.message);
          }

          await this.prisma.securityEvent.update({
            where: { id: created.id },
            data: { anomalyScore: anomalyResult.score },
          }).catch(() => {});

          let corrResult: any = null;
          try {
            corrResult = await this.correlationEngine.correlate({
              ...created,
              userId: created.userId ?? null,
              deviceId: created.deviceId ?? null,
              metadata: parsedMeta,
              anomalyScore: anomalyResult.score,
            });
          } catch (e: any) {
            console.error('[Sim] Correlation error:', e?.message);
          }

          if (corrResult?.isNew && corrResult.incidentId) {
            sim.incidentId = corrResult.incidentId;

            let risk: any = null;
            try {
              risk = await this.riskEngine.computeForIncident(corrResult.incidentId);
            } catch (e: any) {
              console.error('[Sim] Risk computation error:', e?.message);
            }

            try {
              await this.notificationsService.create({
                organizationId: sim.organizationId,
                category: NotificationCategory.CRITICAL_INCIDENT,
                severity: Severity.CRITICAL,
                title: `Incident ${corrResult.incidentCode}`,
                body: `Simulation created incident: ${corrResult.incidentCode} (Risk: ${risk?.score || 0}/100)`,
                link: `/incidents/${corrResult.incidentId}`,
              });
            } catch (e: any) {
              console.error('[Sim] Notification error:', e?.message);
            }

            if (sim.userId) {
              try {
                await this.autoRespond(sim, corrResult.incidentId, risk?.score || 0);
              } catch (e: any) {
                console.error('[Sim] Auto-respond error:', e?.message);
              }
            }
          }
        } catch (e: any) {
          console.error('[Sim] Event processing error:', e?.message);
        }
      }

      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 8000);
        sim.timers.push(timer);
      });
    }

    sim.state = SimulationState.COMPLETED;
    this.prisma.simulationRun.update({ where: { id: sim.id }, data: { state: SimulationState.COMPLETED, completedAt: new Date() } });
    this.emitProgress(sim, `Simulation complete: ${scenario.name}`);
    } catch (err: any) {
      console.error(`[Simulation Error] Scenario ${scenario.id}:`, err?.message || err);
      sim.state = SimulationState.STOPPED;
      this.prisma.simulationRun.update({ where: { id: sim.id }, data: { state: SimulationState.STOPPED, completedAt: new Date() } });
      this.emitProgress(sim, `Simulation error: ${err?.message || 'Unknown error'}`);
    }
  }

  private generateStageEvents(scenarioId: SimulationScenario, stageIndex: number, orgId: string, targetUserId: string) {
    const now = new Date();
    const DEMO_IP = '203.0.113.42';
    const DEMO_LOC = 'Lagos, Nigeria';
    const DEMO_LOC_NORMAL = 'New York, US';

    const eventTemplates: Record<string, Record<number, any[]>> = {
      [SimulationScenario.BRUTE_FORCE_ACCOUNT_COMPROMISE]: {
        0: [{ eventType: 'LOGIN_FAILURE', source: 'auth-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.HIGH, metadata: { reason: 'Invalid password' } }],
        1: [
          { eventType: 'LOGIN_FAILURE', source: 'auth-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.HIGH, metadata: { reason: 'Invalid password' } },
          { eventType: 'LOGIN_FAILURE', source: 'auth-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.HIGH, metadata: { reason: 'Invalid password' } },
          { eventType: 'LOGIN_FAILURE', source: 'auth-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.HIGH, metadata: { reason: 'Invalid password' } },
        ],
        2: [{ eventType: 'LOGIN_SUCCESS', source: 'auth-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.INFO, metadata: { method: 'password', device: 'DEVICE-UNKNOWN-1' } }],
        3: [{ eventType: 'NEW_DEVICE', source: 'device-monitor', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.MEDIUM, metadata: { deviceName: 'Unknown Chrome/Linux', previouslySeen: false } }],
        4: [{ eventType: 'PRIVILEGE_CHANGE', source: 'iam-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.CRITICAL, metadata: { from: 'STANDARD', to: 'ADMIN', auto: false } }],
        5: [{ eventType: 'MASS_FILE_ACCESS', source: 'file-monitor', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.CRITICAL, metadata: { filesAccessed: 247, folder: '/confidential/reports' } }],
        6: [{ eventType: 'DATA_TRANSFER', source: 'network-monitor', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.CRITICAL, metadata: { bytesTransferred: 15728640, destination: 'external-ip' } }],
      },
      [SimulationScenario.COMPROMISED_DEVICE]: {
        0: [{ eventType: 'SESSION_CREATED', source: 'session-service', ip: '198.51.100.23', location: 'Berlin, Germany', severity: Severity.MEDIUM, metadata: { deviceType: 'desktop' } }],
        1: [{ eventType: 'UNUSUAL_API_VOLUME', source: 'api-gateway', ip: '198.51.100.23', location: 'Berlin, Germany', severity: Severity.HIGH, metadata: { requestsPerMinute: 450, baselineMax: 50 } }],
        2: [{ eventType: 'FILE_ACCESS', source: 'file-monitor', ip: '198.51.100.23', location: 'Berlin, Germany', severity: Severity.MEDIUM, metadata: { filesAccessed: 89, pattern: 'enumeration' } }],
        3: [{ eventType: 'MASS_FILE_ACCESS', source: 'file-monitor', ip: '198.51.100.23', location: 'Berlin, Germany', severity: Severity.CRITICAL, metadata: { filesAccessed: 412, folder: '/shared/documents' } }],
        4: [{ eventType: 'DATA_TRANSFER', source: 'network-monitor', ip: '198.51.100.23', location: 'Berlin, Germany', severity: Severity.CRITICAL, metadata: { bytesTransferred: 25165824, destination: 'unknown-server' } }],
        5: [{ eventType: 'ADMIN_ACTION', source: 'admin-service', ip: '198.51.100.23', location: 'Berlin, Germany', severity: Severity.CRITICAL, metadata: { action: 'disable-logging', success: true } }],
      },
      [SimulationScenario.PRIVILEGE_ESCALATION]: {
        0: [{ eventType: 'LOGIN_SUCCESS', source: 'auth-service', ip: '192.0.2.15', location: 'Tokyo, Japan', severity: Severity.MEDIUM, metadata: { time: '03:17', normalWindow: '09:00-18:00' } }],
        1: [{ eventType: 'ADMIN_ACTION', source: 'admin-service', ip: '192.0.2.15', location: 'Tokyo, Japan', severity: Severity.HIGH, metadata: { action: 'access-restricted', result: 'denied' } }],
        2: [{ eventType: 'PRIVILEGE_CHANGE', source: 'iam-service', ip: '192.0.2.15', location: 'Tokyo, Japan', severity: Severity.CRITICAL, metadata: { from: 'STANDARD', to: 'ADMIN', method: 'role-escalation' } }],
        3: [{ eventType: 'FILE_ACCESS', source: 'file-monitor', ip: '192.0.2.15', location: 'Tokyo, Japan', severity: Severity.HIGH, metadata: { filesAccessed: 34, folder: '/admin/config' } }],
        4: [{ eventType: 'PASSWORD_CHANGE', source: 'auth-service', ip: '192.0.2.15', location: 'Tokyo, Japan', severity: Severity.HIGH, metadata: { method: 'self-service' } }],
        5: [{ eventType: 'SESSION_CREATED', source: 'session-service', ip: '192.0.2.15', location: 'Tokyo, Japan', severity: Severity.MEDIUM, metadata: { note: 'New session after privilege change' } }],
      },
      [SimulationScenario.INSIDER_ABUSE]: {
        0: [{ eventType: 'LOGIN_SUCCESS', source: 'auth-service', ip: '198.51.100.55', location: 'Office', severity: Severity.MEDIUM, metadata: { time: '02:45', normalWindow: '08:00-19:00' } }],
        1: [{ eventType: 'NEW_DEVICE', source: 'device-monitor', ip: '198.51.100.55', location: 'Office', severity: Severity.MEDIUM, metadata: { deviceName: 'Personal laptop', managed: false } }],
        2: [{ eventType: 'MASS_FILE_ACCESS', source: 'file-monitor', ip: '198.51.100.55', location: 'Office', severity: Severity.CRITICAL, metadata: { filesAccessed: 380, folders: ['/finance', '/hr', '/legal'] } }],
        3: [{ eventType: 'DATA_TRANSFER', source: 'network-monitor', ip: '198.51.100.55', location: 'Office', severity: Severity.CRITICAL, metadata: { bytesTransferred: 52428800, destination: 'personal-cloud' } }],
        4: [{ eventType: 'SESSION_TERMINATED', source: 'session-service', ip: '198.51.100.55', location: 'Office', severity: Severity.LOW, metadata: { reason: 'normal-logout' } }],
      },
      [SimulationScenario.DATA_EXFILTRATION]: {
        0: [{ eventType: 'API_REQUEST', source: 'api-gateway', ip: '10.0.0.88', location: 'London, UK', severity: Severity.INFO, metadata: { requestsPerMinute: 65, baselineMax: 50 } }],
        1: [{ eventType: 'UNUSUAL_API_VOLUME', source: 'api-gateway', ip: '10.0.0.88', location: 'London, UK', severity: Severity.HIGH, metadata: { requestsPerMinute: 320, baselineMax: 50 } }],
        2: [{ eventType: 'MASS_FILE_ACCESS', source: 'file-monitor', ip: '10.0.0.88', location: 'London, UK', severity: Severity.CRITICAL, metadata: { filesAccessed: 560, folder: '/sensitive/patents' } }],
        3: [{ eventType: 'DATA_TRANSFER', source: 'network-monitor', ip: '10.0.0.88', location: 'London, UK', severity: Severity.CRITICAL, metadata: { bytesTransferred: 104857600, destination: 'suspicious-vps' } }],
        4: [{ eventType: 'DATA_TRANSFER', source: 'network-monitor', ip: '10.0.0.88', location: 'London, UK', severity: Severity.CRITICAL, metadata: { bytesTransferred: 209715200, destination: 'suspicious-vps', intelHit: true } }],
        5: [{ eventType: 'LOGIN_FAILURE', source: 'auth-service', ip: '10.0.0.88', location: 'London, UK', severity: Severity.HIGH, metadata: { reason: 'account-locked-after-exfil' } }],
      },
      [SimulationScenario.MULTI_STAGE_ATTACK]: {
        0: [
          { eventType: 'LOGIN_FAILURE', source: 'auth-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.HIGH, metadata: { reason: 'Invalid password' } },
          { eventType: 'LOGIN_FAILURE', source: 'auth-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.HIGH, metadata: { reason: 'Invalid password' } },
          { eventType: 'MFA_FAILURE', source: 'auth-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.HIGH, metadata: { reason: 'MFA code invalid' } },
        ],
        1: [{ eventType: 'LOGIN_SUCCESS', source: 'auth-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.INFO, metadata: { method: 'password', newDevice: true } }],
        2: [
          { eventType: 'NEW_DEVICE', source: 'device-monitor', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.MEDIUM, metadata: { deviceName: 'Unknown device' } },
          { eventType: 'PRIVILEGE_CHANGE', source: 'iam-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.CRITICAL, metadata: { from: 'STANDARD', to: 'ADMIN' } },
        ],
        3: [
          { eventType: 'PASSWORD_CHANGE', source: 'auth-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.HIGH, metadata: { method: 'self-service' } },
          { eventType: 'LOCATION_CHANGE', source: 'geo-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.MEDIUM, metadata: { from: DEMO_LOC_NORMAL, to: DEMO_LOC } },
        ],
        4: [{ eventType: 'MASS_FILE_ACCESS', source: 'file-monitor', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.CRITICAL, metadata: { filesAccessed: 890, folders: ['/finance', '/engineering', '/hr'] } }],
        5: [{ eventType: 'DATA_TRANSFER', source: 'network-monitor', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.CRITICAL, metadata: { bytesTransferred: 104857600, destination: 'external-server', intelHit: true } }],
        6: [{ eventType: 'SESSION_TERMINATED', source: 'session-service', ip: DEMO_IP, location: DEMO_LOC, severity: Severity.LOW, metadata: { reason: 'auto-containment' } }],
      },
    };

    const template = eventTemplates[scenarioId]?.[stageIndex] || [];
    return template.map((t: any) => ({
      organizationId: orgId,
      userId: targetUserId,
      deviceId: null,
      ...t,
      timestamp: new Date(now.getTime() + stageIndex * 1000),
    }));
  }

  private async autoRespond(sim: ActiveSimulation, incidentId: string, riskScore: number) {
    if (riskScore >= 50) {
      await this.responseService.executeAction({
        organizationId: sim.organizationId,
        incidentId,
        type: ResponseActionType.TERMINATE_SESSION,
        targetEntity: `session:${sim.userId}`,
        initiatedById: sim.userId,
      });
    }

    if (riskScore >= 75) {
      await this.responseService.executeAction({
        organizationId: sim.organizationId,
        incidentId,
        type: ResponseActionType.REQUIRE_MFA,
        targetEntity: `user:${sim.userId}`,
        initiatedById: sim.userId,
      });
      await this.responseService.executeAction({
        organizationId: sim.organizationId,
        incidentId,
        type: ResponseActionType.NOTIFY_TEAM,
        targetEntity: `incident:${incidentId}`,
        initiatedById: sim.userId,
      });
    }

    if (riskScore >= 90) {
      await this.responseService.executeAction({
        organizationId: sim.organizationId,
        incidentId,
        type: ResponseActionType.CREATE_TICKET,
        targetEntity: `incident:${incidentId}`,
        initiatedById: sim.userId,
      });
    }
  }

  private emitProgress(sim: ActiveSimulation, message: string) {
    const scenario = SCENARIOS.find(s => s.id === sim.scenario);
    this.eventBus.emit({
      type: WS_EVENTS.SIMULATION_PROGRESS,
      organizationId: sim.organizationId,
      payload: {
        simulationId: sim.id,
        scenario: sim.scenario,
        state: sim.state,
        stageIndex: sim.stageIndex,
        totalStages: scenario?.stages.length || 0,
        stageLabel: scenario?.stages[sim.stageIndex]?.label || '',
        incidentCode: null,
        incidentId: sim.incidentId,
        message,
      },
    });
  }
}
