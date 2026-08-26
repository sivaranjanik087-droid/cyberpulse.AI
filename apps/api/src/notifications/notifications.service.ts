import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventBusService } from '../event-bus/event-bus.service';
import { NotificationCategory, Severity, WS_EVENTS } from '@cyberpulse/shared';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private eventBus: EventBusService,
  ) {}

  async create(params: {
    organizationId: string;
    userId?: string;
    category: NotificationCategory;
    severity: Severity;
    title: string;
    body: string;
    link?: string;
  }) {
    const notification = await this.prisma.notification.create({
      data: {
        organizationId: params.organizationId,
        userId: params.userId,
        category: params.category,
        severity: params.severity,
        title: params.title,
        body: params.body,
        link: params.link || null,
      },
    });

    this.eventBus.emit({
      type: WS_EVENTS.NOTIFICATION,
      organizationId: params.organizationId,
      payload: {
        id: notification.id,
        category: notification.category,
        severity: notification.severity,
        title: notification.title,
        body: notification.body,
        read: false,
        createdAt: notification.createdAt.toISOString(),
      },
    });

    return notification;
  }

  async findAll(organizationId: string, userId?: string, page = 1, pageSize = 50) {
    const where: any = { organizationId };
    if (userId) where.userId = userId;
    const [total, items] = await Promise.all([
      this.prisma.notification.count({ where }),
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return { items, total, page, pageSize, pageCount: Math.ceil(total / pageSize) };
  }

  async markRead(id: string) {
    return this.prisma.notification.update({ where: { id }, data: { read: true } });
  }

  async markAllRead(organizationId: string, userId?: string) {
    const where: any = { organizationId, read: false };
    if (userId) where.userId = userId;
    return this.prisma.notification.updateMany({ where, data: { read: true } });
  }

  async unreadCount(organizationId: string, userId?: string) {
    const where: any = { organizationId, read: false };
    if (userId) where.userId = userId;
    return this.prisma.notification.count({ where });
  }
}
