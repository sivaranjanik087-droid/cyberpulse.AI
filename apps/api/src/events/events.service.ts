import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventBusService } from '../event-bus/event-bus.service';
import { Severity, SecurityEventType, WS_EVENTS } from '@cyberpulse/shared';

@Injectable()
export class EventsService {
  constructor(
    private prisma: PrismaService,
    private eventBus: EventBusService,
  ) {}

  async ingest(event: {
    organizationId: string;
    userId?: string;
    deviceId?: string;
    eventType: string;
    source: string;
    ip?: string;
    location?: string;
    metadata?: Record<string, unknown>;
    severity?: Severity;
    timestamp?: Date;
  }) {
    const severity = event.severity || this.inferSeverity(event.eventType);
    const created = await this.prisma.securityEvent.create({
      data: {
        timestamp: event.timestamp || new Date(),
        organizationId: event.organizationId,
        userId: event.userId || null,
        deviceId: event.deviceId || null,
        eventType: event.eventType,
        source: event.source,
        ip: event.ip || null,
        location: event.location || null,
        metadata: event.metadata ? JSON.stringify(event.metadata) : null,
        severity,
      },
    });

    this.eventBus.emit({
      type: WS_EVENTS.SECURITY_EVENT,
      organizationId: event.organizationId,
      payload: {
        id: created.id,
        timestamp: created.timestamp.toISOString(),
        eventType: created.eventType,
        severity: created.severity,
        source: created.source,
        ip: created.ip,
        location: created.location,
        userId: created.userId,
        deviceId: created.deviceId,
        anomalyScore: null,
      },
    });

    return created;
  }

  async findAll(
    organizationId: string,
    page = 1,
    pageSize = 50,
    filters?: {
      eventType?: string;
      severity?: string;
      userId?: string;
      deviceId?: string;
      from?: Date;
      to?: Date;
      search?: string;
    },
  ) {
    const where: any = { organizationId };
    if (filters?.eventType) where.eventType = filters.eventType;
    if (filters?.severity) where.severity = filters.severity;
    if (filters?.userId) where.userId = filters.userId;
    if (filters?.deviceId) where.deviceId = filters.deviceId;
    if (filters?.from || filters?.to) {
      where.timestamp = {};
      if (filters.from) where.timestamp.gte = filters.from;
      if (filters.to) where.timestamp.lte = filters.to;
    }
    const [total, items] = await Promise.all([
      this.prisma.securityEvent.count({ where }),
      this.prisma.securityEvent.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return { items, total, page, pageSize, pageCount: Math.ceil(total / pageSize) };
  }

  async findById(id: string) {
    return this.prisma.securityEvent.findUnique({ where: { id } });
  }

  async getStats(organizationId: string) {
    const now = new Date();
    const fiveMinAgo = new Date(now.getTime() - 5 * 60 * 1000);
    const count = await this.prisma.securityEvent.count({
      where: { organizationId, timestamp: { gte: fiveMinAgo } },
    });
    return { eventsPerMinute: Math.round(count / 5) };
  }

  private inferSeverity(eventType: string): Severity {
    switch (eventType) {
      case 'LOGIN_FAILURE':
      case 'MFA_FAILURE':
      case 'PRIVILEGE_CHANGE':
        return Severity.HIGH;
      case 'MASS_FILE_ACCESS':
      case 'UNUSUAL_API_VOLUME':
      case 'DATA_TRANSFER':
        return Severity.CRITICAL;
      case 'NEW_DEVICE':
      case 'LOCATION_CHANGE':
      case 'PASSWORD_CHANGE':
        return Severity.MEDIUM;
      case 'ADMIN_ACTION':
        return Severity.MEDIUM;
      case 'LOGIN_SUCCESS':
      case 'SESSION_CREATED':
      case 'SESSION_TERMINATED':
      case 'FILE_ACCESS':
      case 'API_REQUEST':
        return Severity.INFO;
      default:
        return Severity.LOW;
    }
  }
}
