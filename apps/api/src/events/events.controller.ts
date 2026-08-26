import { Controller, Get, Param, Query, Post, Body, UseGuards, Req } from '@nestjs/common';
import { EventsService } from './events.service';
import { JwtAuthGuard, Roles } from '../auth/auth.guard';
import { UserRole } from '@cyberpulse/shared';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class EventsController {
  constructor(private eventsService: EventsService) {}

  @Get()
  findAll(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
    @Query('eventType') eventType?: string,
    @Query('severity') severity?: string,
    @Query('userId') userId?: string,
    @Query('deviceId') deviceId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('search') search?: string,
  ) {
    const _page = (parseInt(String(page)) || 1);
    const _pageSize = (parseInt(String(pageSize)) || 50);
    return this.eventsService.findAll(req.organizationId, _page, _pageSize, {
      eventType, severity, userId, deviceId,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
      search,
    });
  }

  @Get('stats')
  getStats(@Req() req: any) {
    return this.eventsService.getStats(req.organizationId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.eventsService.findById(id);
  }

  @Post('ingest')
  @Roles(UserRole.SUPER_ADMIN, UserRole.SECURITY_ADMIN, UserRole.SOC_ANALYST)
  ingest(@Req() req: any, @Body() body: any) {
    return this.eventsService.ingest({ ...body, organizationId: req.organizationId });
  }
}
