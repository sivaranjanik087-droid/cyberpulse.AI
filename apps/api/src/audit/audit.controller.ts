import { Controller, Get, Query, UseGuards, Req } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/auth.guard';

@Controller('audit')
@UseGuards(JwtAuthGuard)
export class AuditController {
  constructor(private auditService: AuditService) {}

  @Get()
  findAll(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
    @Query('action') action?: string,
    @Query('actorEmail') actorEmail?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const _page = (parseInt(String(page)) || 1);
    const _pageSize = (parseInt(String(pageSize)) || 50);
    return this.auditService.findAll(req.organizationId, _page, _pageSize, {
      action,
      actorEmail,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
    });
  }
}
