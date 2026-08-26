import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DevicesService {
  constructor(private prisma: PrismaService) {}

  async findAll(organizationId: string, page = 1, pageSize = 50) {
    const where = { organizationId };
    const [total, items] = await Promise.all([
      this.prisma.device.count({ where }),
      this.prisma.device.findMany({
        where,
        orderBy: { riskScore: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return { items, total, page, pageSize, pageCount: Math.ceil(total / pageSize) };
  }

  async findOne(id: string) {
    const device = await this.prisma.device.findUnique({
      where: { id },
      include: {
        _count: { select: { securityEvents: true, incidents: true } },
        securityEvents: {
          orderBy: { timestamp: 'desc' },
          take: 20,
        },
        incidents: {
          orderBy: { detectedAt: 'desc' },
          take: 10,
        },
      },
    });
    return device;
  }

  async getRiskTopN(organizationId: string, limit = 10) {
    return this.prisma.device.findMany({
      where: { organizationId },
      orderBy: { riskScore: 'desc' },
      take: limit,
      select: { id: true, name: true, os: true, status: true, riskScore: true, anomalyCount: true, lastSeenAt: true },
    });
  }

  async updateRiskScore(id: string, riskScore: number) {
    await this.prisma.device.update({ where: { id }, data: { riskScore, lastSeenAt: new Date() } });
  }
}
