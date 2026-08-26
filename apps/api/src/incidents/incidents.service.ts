import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventBusService } from '../event-bus/event-bus.service';
import { WS_EVENTS, Severity } from '@cyberpulse/shared';

@Injectable()
export class IncidentsService {
  constructor(
    private prisma: PrismaService,
    private eventBus: EventBusService,
  ) {}

  async findAll(
    organizationId: string,
    page = 1,
    pageSize = 50,
    filters?: { status?: string; severity?: string; classification?: string },
  ) {
    const where: any = { organizationId };
    if (filters?.status) where.status = filters.status;
    if (filters?.severity) where.severity = filters.severity;
    if (filters?.classification) where.classification = filters.classification;

    const [total, items] = await Promise.all([
      this.prisma.incident.count({ where }),
      this.prisma.incident.findMany({
        where,
        orderBy: { detectedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return { items, total, page, pageSize, pageCount: Math.ceil(total / pageSize) };
  }

  async findOne(id: string) {
    const incident = await this.prisma.incident.findUnique({
      where: { id },
      include: {
        events: {
          include: { event: true },
          orderBy: { sequenceNum: 'asc' },
        },
        notes: { orderBy: { createdAt: 'asc' } },
        riskAssessments: { orderBy: { computedAt: 'desc' }, take: 1 },
        responseActions: { orderBy: { createdAt: 'desc' } },
        user: { select: { id: true, name: true, email: true, role: true } },
        device: { select: { id: true, name: true, os: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
      },
    });
    if (!incident) throw new NotFoundException('Incident not found');

    const timeline = incident.events.map((ie) => ({
      timestamp: ie.event.timestamp.toISOString(),
      eventType: ie.event.eventType,
      severity: ie.event.severity,
      description: `${ie.event.eventType} from ${ie.event.ip || 'unknown'} at ${ie.event.location || 'unknown location'}`,
      anomalyScore: ie.event.anomalyScore,
      eventId: ie.eventId,
    }));

    const latestRisk = incident.riskAssessments[0];
    const explanation = latestRisk
      ? {
          headline: `${incident.classification} - ${incident.severity}`,
          whyFlagged: (JSON.parse(latestRisk.factors || '[]') as any[]).map((f: any) => `${f.factor}: ${f.detail}`),
          baselineComparison: [],
          correlatedEvents: incident.events.length,
          confidence: incident.confidence,
          recommendedAction: this.getRecommendedAction(incident.classification, incident.riskScore),
        }
      : null;

    const prediction = latestRisk
      ? {
          probability: latestRisk.predictedRisk ? Math.min(0.3 + (latestRisk.score / 100) * 0.6, 0.98) : 0,
          predictedRisk: latestRisk.predictedRisk || incident.riskScore,
          horizonMinutes: 15,
          drivers: (JSON.parse(latestRisk.predictionDrivers || '[]') as any[]),
          narrative: latestRisk.predictionNarrative || '',
        }
      : null;

    return {
      ...incident,
      timeline,
      explanation,
      prediction,
      eventCount: incident.events.length,
      riskScore: latestRisk?.score || incident.riskScore,
    };
  }

  async updateStatus(id: string, status: string, userId?: string) {
    const incident = await this.prisma.incident.findUnique({ where: { id } });
    if (!incident) throw new NotFoundException('Incident not found');

    const update: any = { status };
    if (status === 'CONTAINED') update.containedAt = new Date();
    if (status === 'RESOLVED') update.resolvedAt = new Date();

    const updated = await this.prisma.incident.update({ where: { id }, data: update });

    this.eventBus.emit({
      type: WS_EVENTS.INCIDENT_UPDATED,
      organizationId: incident.organizationId,
      payload: { id, status, code: incident.code, title: incident.title },
    });

    return updated;
  }

  async assign(id: string, assignedToId: string) {
    return this.prisma.incident.update({ where: { id }, data: { assignedToId, status: 'INVESTIGATING' } });
  }

  async addNote(incidentId: string, content: string, authorId?: string, authorName?: string) {
    return this.prisma.incidentNote.create({
      data: { incidentId, content, authorId, authorName },
    });
  }

  async getMetrics(organizationId: string) {
    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [active, critical, contained, totalRecent] = await Promise.all([
      this.prisma.incident.count({ where: { organizationId, status: { in: ['OPEN', 'INVESTIGATING'] } } }),
      this.prisma.incident.count({ where: { organizationId, severity: Severity.CRITICAL, status: { in: ['OPEN', 'INVESTIGATING'] } } }),
      this.prisma.incident.count({ where: { organizationId, status: 'CONTAINED' } }),
      this.prisma.incident.findMany({
        where: { organizationId, detectedAt: { gte: last24h } },
        select: { detectedAt: true, containedAt: true, resolvedAt: true, status: true },
      }),
    ]);

    // MTTD: average time from first event to detection
    let mttdMinutes: number | null = null;
    let mttrMinutes: number | null = null;

    const containedIncidents = totalRecent.filter(i => i.containedAt);
    if (containedIncidents.length > 0) {
      const totalMinutes = containedIncidents.reduce((sum, i) => {
        return sum + ((i.containedAt!.getTime() - i.detectedAt.getTime()) / 60000);
      }, 0);
      mttdMinutes = Math.round(totalMinutes / containedIncidents.length);
    }

    const resolvedIncidents = totalRecent.filter(i => i.resolvedAt && i.detectedAt);
    if (resolvedIncidents.length > 0) {
      const totalMin = resolvedIncidents.reduce((sum, i) => {
        return sum + ((i.resolvedAt!.getTime() - i.detectedAt.getTime()) / 60000);
      }, 0);
      mttrMinutes = Math.round(totalMin / resolvedIncidents.length);
    }

    // Threat level
    let threatLevel = 'NORMAL';
    if (critical > 0) threatLevel = 'CRITICAL';
    else if (active > 5) threatLevel = 'HIGH';
    else if (active > 0) threatLevel = 'ELEVATED';

    return { activeIncidents: active, criticalIncidents: critical, incidentsContained: contained, mttdMinutes, mttrMinutes, threatLevel };
  }

  private getRecommendedAction(classification: string, riskScore: number): string {
    if (riskScore >= 75) return 'IMMEDIATE: Restrict access, require MFA, notify SOC team, begin investigation';
    if (riskScore >= 50) return 'HIGH PRIORITY: Monitor closely, investigate within 1 hour, consider session restriction';
    if (riskScore >= 25) return 'MONITOR: Log activity, investigate within 4 hours, review access patterns';
    return 'LOG: Continue monitoring, investigate during next business day';
  }
}
