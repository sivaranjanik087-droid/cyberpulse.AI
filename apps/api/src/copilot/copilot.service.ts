import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CopilotService {
  constructor(private prisma: PrismaService) {}

  async query(organizationId: string, question: string): Promise<{ answer: string; data?: any }> {
    const q = question.toLowerCase();

    if (q.includes('critical incident') || q.includes('most critical')) {
      const incidents = await this.prisma.incident.findMany({
        where: { organizationId, severity: 'CRITICAL', status: { in: ['OPEN', 'INVESTIGATING'] } },
        orderBy: { riskScore: 'desc' },
        take: 5,
      });
      if (incidents.length === 0) {
        return { answer: 'There are currently no critical incidents. The system is operating normally.' };
      }
      const list = incidents.map(i => `- ${i.code}: ${i.title} (Risk: ${i.riskScore}/100, Status: ${i.status})`).join('\n');
      return { answer: `Found ${incidents.length} critical incident(s):\n${list}`, data: incidents };
    }

    if (q.includes('why') && (q.includes('user') || q.includes('high risk') || q.includes('risk'))) {
      const topUsers = await this.prisma.behaviorProfile.findMany({
        where: { organizationId, riskScore: { gte: 50 } },
        orderBy: { riskScore: 'desc' },
        take: 3,
        include: { user: { select: { name: true, email: true } } },
      });
      if (topUsers.length === 0) {
        return { answer: 'No users currently have elevated risk scores.' };
      }
      const details = topUsers.map(u =>
        `${u.user.name} (${u.user.email}): Risk ${Math.round(u.riskScore)}/100. Known locations: ${JSON.parse(u.knownLocations).length}, Known devices: ${JSON.parse(u.knownDeviceIds).length}.`
      ).join('\n');
      return { answer: `High-risk users:\n${details}`, data: topUsers };
    }

    if (q.includes('attack timeline') || q.includes('incident timeline')) {
      const incident = await this.prisma.incident.findFirst({
        where: { organizationId, status: { in: ['OPEN', 'INVESTIGATING'] } },
        orderBy: { detectedAt: 'desc' },
        include: { events: { include: { event: true }, orderBy: { sequenceNum: 'asc' } } },
      });
      if (!incident) return { answer: 'No active incidents with timelines.' };
      const timeline = incident.events.map(ie =>
        `${ie.event.timestamp.toISOString().split('T')[1].split('.')[0]} - ${ie.event.eventType} (${ie.event.severity})`
      ).join('\n');
      return { answer: `Timeline for ${incident.code}:\n${timeline}`, data: incident };
    }

    if (q.includes('response') && (q.includes('action') || q.includes('taken'))) {
      const actions = await this.prisma.responseAction.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });
      if (actions.length === 0) return { answer: 'No response actions have been taken recently.' };
      const list = actions.map(a => `- ${a.type}: ${a.result || 'pending'} (Target: ${a.targetEntity})`).join('\n');
      return { answer: `Recent response actions:\n${list}`, data: actions };
    }

    if (q.includes('abnormal') && q.includes('login')) {
      const anomalies = await this.prisma.anomaly.findMany({
        where: { organizationId, eventType: { in: ['LOGIN_FAILURE', 'LOGIN_SUCCESS'] } },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { user: { select: { name: true, email: true } } },
      });
      if (anomalies.length === 0) return { answer: 'No login anomalies detected recently.' };
      const list = anomalies.map(a =>
        `- ${a.user?.name || 'Unknown'}: Score ${Math.round(a.score * 100)}% at ${a.createdAt.toISOString()}`
      ).join('\n');
      return { answer: `Recent login anomalies:\n${list}`, data: anomalies };
    }

    if (q.includes('status') || q.includes('overview') || q.includes('summary')) {
      const [incidents, anomalies, events] = await Promise.all([
        this.prisma.incident.count({ where: { organizationId, status: { in: ['OPEN', 'INVESTIGATING'] } } }),
        this.prisma.anomaly.count({ where: { organizationId } }),
        this.prisma.securityEvent.count({ where: { organizationId } }),
      ]);
      return { answer: `System overview: ${incidents} active incidents, ${anomalies} total anomalies detected, ${events} total events processed. Type a specific question for detailed information.` };
    }

    return { answer: 'I can help with: critical incidents, user risk explanations, attack timelines, response actions, login anomalies, and system status. Try asking about any of these topics.' };
  }
}
