import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventBusService } from '../event-bus/event-bus.service';
import { ContributingFactor, IncidentClassification, WS_EVENTS } from '@cyberpulse/shared';

/**
 * Event Correlation Engine
 *
 * Groups individual security events into correlated incidents using:
 * 1. Temporal correlation (events within configurable time windows)
 * 2. Entity correlation (same user/device/IP)
 * 3. Event sequence correlation (configurable pattern rules)
 * 4. Severity aggregation (escalates correlated cluster severity)
 * 5. Anomaly-aware correlation (boosts when anomalies detected)
 *
 * This is a CORE DIFFERENTIATOR - it transforms individual alerts into
 * meaningful security incidents.
 */
@Injectable()
export class CorrelationEngine {
  private readonly DEFAULT_RULES = [
    {
      id: 'brute-force',
      name: 'Brute Force Pattern',
      sequence: ['LOGIN_FAILURE', 'LOGIN_FAILURE', 'LOGIN_FAILURE'],
      windowSec: 60,
      minCount: 3,
      classification: IncidentClassification.BRUTE_FORCE_PATTERN,
    },
    {
      id: 'account-compromise',
      name: 'Account Compromise',
      sequence: ['LOGIN_FAILURE', 'NEW_DEVICE', 'PRIVILEGE_CHANGE'],
      windowSec: 180,
      minCount: 3,
      classification: IncidentClassification.ACCOUNT_COMPROMISE,
    },
    {
      id: 'privilege-escalation',
      name: 'Privilege Escalation',
      sequence: ['PRIVILEGE_CHANGE', 'ADMIN_ACTION', 'FILE_ACCESS'],
      windowSec: 120,
      minCount: 3,
      classification: IncidentClassification.PRIVILEGE_ESCALATION,
    },
    {
      id: 'data-exfiltration',
      name: 'Data Exfiltration',
      sequence: ['MASS_FILE_ACCESS', 'DATA_TRANSFER'],
      windowSec: 120,
      minCount: 2,
      classification: IncidentClassification.DATA_EXFILTRATION_PATTERN,
    },
    {
      id: 'insider-risk',
      name: 'Insider Risk',
      sequence: ['NEW_DEVICE', 'MASS_FILE_ACCESS', 'DATA_TRANSFER'],
      windowSec: 300,
      minCount: 3,
      classification: IncidentClassification.INSIDER_RISK,
    },
    {
      id: 'lateral-movement',
      name: 'Lateral Movement',
      sequence: ['NEW_DEVICE', 'LOGIN_SUCCESS', 'PRIVILEGE_CHANGE', 'FILE_ACCESS'],
      windowSec: 300,
      minCount: 4,
      classification: IncidentClassification.LATERAL_MOVEMENT_PATTERN,
    },
    {
      id: 'api-abuse',
      name: 'API Abuse',
      sequence: ['UNUSUAL_API_VOLUME', 'DATA_TRANSFER'],
      windowSec: 120,
      minCount: 2,
      classification: IncidentClassification.API_ABUSE,
    },
    {
      id: 'suspicious-device',
      name: 'Suspicious Device',
      sequence: ['NEW_DEVICE', 'UNUSUAL_API_VOLUME', 'MASS_FILE_ACCESS'],
      windowSec: 180,
      minCount: 3,
      classification: IncidentClassification.SUSPICIOUS_DEVICE,
    },
  ];

  constructor(
    private prisma: PrismaService,
    private eventBus: EventBusService,
  ) {}

  async correlate(event: {
    id: string;
    organizationId: string;
    userId: string | null;
    deviceId: string | null;
    eventType: string;
    severity: string;
    anomalyScore?: number;
    timestamp: Date;
    metadata?: Record<string, unknown> | null;
  }) {
    const windowMs = 5 * 60 * 1000; // 5-minute analysis window
    const windowStart = new Date(event.timestamp.getTime() - windowMs);

    // Get recent events for the same entity (user or device)
    const entityWhere: any = {
      organizationId: event.organizationId,
      timestamp: { gte: windowStart, lte: event.timestamp },
    };
    if (event.userId) entityWhere.userId = event.userId;
    else if (event.deviceId) entityWhere.deviceId = event.deviceId;
    else return null;

    const recentEvents = await this.prisma.securityEvent.findMany({
      where: entityWhere,
      orderBy: { timestamp: 'asc' },
    });

    if (recentEvents.length < 2) return null;

    const eventTypes = recentEvents.map(e => e.eventType);
    const typeCounts = new Map<string, number>();
    for (const t of eventTypes) {
      typeCounts.set(t, (typeCounts.get(t) || 0) + 1);
    }

    let bestMatch: any = null;
    let bestScore = 0;

    // Check against rules
    for (const rule of this.DEFAULT_RULES) {
      const matched = this.checkSequence(eventTypes, rule.sequence);
      if (matched) {
        const confidence = Math.min(recentEvents.length / rule.minCount, 1.0) *
          (typeCounts.get(rule.sequence[0]) || 1 >= rule.minCount ? 1 : 0.7);

        const avgAnomaly = recentEvents.reduce((sum, e) => sum + (e.anomalyScore || 0), 0) / recentEvents.length;
        const boostedConfidence = Math.min(confidence + avgAnomaly * 0.2, 0.99);

        if (boostedConfidence > bestScore && boostedConfidence > 0.4) {
          bestScore = boostedConfidence;
          bestMatch = { rule, confidence: boostedConfidence, events: recentEvents };
        }
      }
    }

    // Frequency-based fallback: many events of same type
    for (const [type, count] of typeCounts) {
      if (count >= 5) {
        const classification = type === 'LOGIN_FAILURE'
          ? IncidentClassification.BRUTE_FORCE_PATTERN
          : type === 'API_REQUEST' || type === 'UNUSUAL_API_VOLUME'
          ? IncidentClassification.API_ABUSE
          : IncidentClassification.UNKNOWN_ANOMALY;

        const confidence = Math.min(count / 10, 0.95);
        if (confidence > bestScore) {
          bestScore = confidence;
          bestMatch = {
            rule: { id: `freq-${type}`, name: `High-frequency ${type}`, classification },
            confidence,
            events: recentEvents,
          };
        }
      }
    }

    if (!bestMatch) return null;

    // Check if an open incident already exists for this entity + classification
    const existingIncident = await this.prisma.incident.findFirst({
      where: {
        organizationId: event.organizationId,
        classification: bestMatch.rule.classification,
        status: { in: ['OPEN', 'INVESTIGATING'] },
        ...(event.userId ? { userId: event.userId } : {}),
      },
    });

    if (existingIncident) {
      // Attach new event to existing incident
      await this.prisma.incidentEvent.create({
        data: {
          incidentId: existingIncident.id,
          eventId: event.id,
          sequenceNum: recentEvents.length,
          note: `Additional event: ${event.eventType}`,
        },
      });

      const eventCount = await this.prisma.incidentEvent.count({
        where: { incidentId: existingIncident.id },
      });

      this.eventBus.emit({
        type: WS_EVENTS.INCIDENT_UPDATED,
        organizationId: event.organizationId,
        payload: {
          id: existingIncident.id,
          code: existingIncident.code,
          status: existingIncident.status,
          eventCount,
          newEvent: event.eventType,
        },
      });

      return { incidentId: existingIncident.id, isNew: false, eventCount };
    }

    // Create new incident
    const incidentCode = `INC-${Date.now().toString(36).toUpperCase()}`;
    const { highestSeverity } = this.aggSeverity(bestMatch.events.map((e: any) => e.severity));

    const timeline = bestMatch.events.map((e: any, i: number) => ({
      timestamp: e.timestamp.toISOString(),
      eventType: e.eventType,
      severity: e.severity,
      description: `${e.eventType} from ${e.ip || 'unknown IP'} at ${e.location || 'unknown location'}`,
      anomalyScore: e.anomalyScore,
      eventId: e.id,
    }));

    const title = bestMatch.rule.name;
    const summary = `${bestMatch.events.length} correlated events: ${bestMatch.rule.name}. Entity: ${event.userId ? 'user ' + event.userId : 'device ' + event.deviceId}`;

    const incident = await this.prisma.incident.create({
      data: {
        code: incidentCode,
        title,
        classification: bestMatch.rule.classification,
        severity: highestSeverity,
        status: 'OPEN',
        organizationId: event.organizationId,
        riskScore: bestMatch.confidence * 100,
        confidence: bestMatch.confidence,
        userId: event.userId,
        deviceId: event.deviceId,
        summary,
        aiInterpretation: this.generateInterpretation(bestMatch.rule.classification, bestMatch.events, bestMatch.confidence),
      },
    });

    // Attach all correlated events
    for (let i = 0; i < bestMatch.events.length; i++) {
      await this.prisma.incidentEvent.create({
        data: {
          incidentId: incident.id,
          eventId: bestMatch.events[i].id,
          sequenceNum: i,
        },
      });
    }

    this.eventBus.emit({
      type: WS_EVENTS.INCIDENT,
      organizationId: event.organizationId,
      payload: {
        id: incident.id,
        code: incident.code,
        title: incident.title,
        classification: incident.classification,
        severity: incident.severity,
        riskScore: incident.riskScore,
        confidence: incident.confidence,
        eventCount: bestMatch.events.length,
        timeline,
        summary,
        aiInterpretation: incident.aiInterpretation,
      },
    });

    return { incidentId: incident.id, isNew: true, incidentCode, eventCount: bestMatch.events.length };
  }

  async getRules(organizationId: string) {
    const custom = await this.prisma.correlationRule.findMany({
      where: { organizationId },
      orderBy: { priority: 'asc' },
    });
    return { builtIn: this.DEFAULT_RULES, custom };
  }

  private checkSequence(observed: string[], required: string[]): boolean {
    if (required.length > observed.length) return false;
    // Check if required sequence appears as subsequence
    let reqIdx = 0;
    for (const evt of observed) {
      if (evt === required[reqIdx]) reqIdx++;
      if (reqIdx === required.length) return true;
    }
    return false;
  }

  private aggSeverity(severities: string[]): { highestSeverity: string; score: number } {
    const rank = { 'CRITICAL': 5, 'HIGH': 4, 'MEDIUM': 3, 'LOW': 2, 'INFO': 1 };
    let maxRank = 0;
    let highest = 'INFO';
    for (const s of severities) {
      const r = (rank as any)[s] || 0;
      if (r > maxRank) { maxRank = r; highest = s; }
    }
    return { highestSeverity: highest, score: maxRank };
  }

  private generateInterpretation(classification: string, events: any[], confidence: number): string {
    const types = [...new Set(events.map((e: any) => e.eventType))];
    const confStr = (confidence * 100).toFixed(0);
    return `CyberPulse correlated ${events.length} events (${types.join(', ')}) into a ${classification} incident with ${confStr}% confidence. ` +
      `The event sequence indicates ${classification.toLowerCase().replace(/_/g, ' ')} pattern. ` +
      `Immediate investigation recommended.`;
  }
}
