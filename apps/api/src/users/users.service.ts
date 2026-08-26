import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@cyberpulse/shared';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll(organizationId: string, page = 1, pageSize = 50) {
    const where = { organizationId };
    const [total, items] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: {
          id: true, email: true, name: true, role: true, department: true,
          jobTitle: true, status: true, organizationId: true, lastLoginAt: true,
          createdAt: true, updatedAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return { items, total, page, pageSize, pageCount: Math.ceil(total / pageSize) };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        behaviorProfile: true,
        _count: { select: { securityEvents: true, anomalies: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    const riskProfile = await this.prisma.behaviorProfile.findUnique({ where: { userId: id } });
    const openIncidents = await this.prisma.incident.findMany({
      where: { userId: id, status: { in: ['OPEN', 'INVESTIGATING'] } },
      select: { id: true, code: true, title: true, severity: true, riskScore: true },
    });
    return {
      ...user,
      riskScore: riskProfile?.riskScore ?? 0,
      anomalyCount: user._count.anomalies,
      eventCount: user._count.securityEvents,
      openIncidents,
      passwordHash: undefined,
    };
  }

  async update(id: string, data: { status?: string; role?: string; department?: string; jobTitle?: string }) {
    return this.prisma.user.update({ where: { id }, data });
  }

  async getRiskTopN(organizationId: string, limit = 10) {
    return this.prisma.behaviorProfile.findMany({
      where: { organizationId },
      orderBy: { riskScore: 'desc' },
      take: limit,
      include: {
        user: { select: { id: true, name: true, email: true, department: true, jobTitle: true } },
      },
    });
  }
}
