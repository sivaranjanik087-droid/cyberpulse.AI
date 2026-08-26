import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class IntelService {
  constructor(private prisma: PrismaService) {}

  async lookup(organizationId: string, ip: string) {
    try {
      const record = await this.prisma.intelRecord.findUnique({
        where: { organizationId_ip: { organizationId, ip } },
      });
      return record || { ip, reputation: 'UNKNOWN', categories: '[]', note: 'No intelligence records found' };
    } catch {
      return { ip, reputation: 'UNKNOWN', categories: '[]', note: 'No intelligence records found' };
    }
  }

  async findAll(organizationId: string, page: any, pageSize: any) {
    const p = parseInt(String(page)) || 1;
    const ps = parseInt(String(pageSize)) || 50;
    const where = { organizationId };
    try {
      const [total, items] = await Promise.all([
        this.prisma.intelRecord.count({ where }),
        this.prisma.intelRecord.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: (p - 1) * ps,
          take: ps,
        }),
      ]);
      return { items, total, page: p, pageSize: ps, pageCount: Math.ceil(total / ps) };
    } catch {
      return { items: [], total: 0, page: p, pageSize: ps, pageCount: 0 };
    }
  }

  async enrichEvent(organizationId: string, ip: string): Promise<boolean> {
    try {
      const record = await this.prisma.intelRecord.findUnique({
        where: { organizationId_ip: { organizationId, ip } },
      });
      return record !== null && (record.reputation === 'MALICIOUS' || record.reputation === 'SUSPICIOUS');
    } catch {
      return false;
    }
  }
}
