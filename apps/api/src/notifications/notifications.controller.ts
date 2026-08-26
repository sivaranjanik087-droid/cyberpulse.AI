import { Controller, Get, Post, Param, Body, Query, UseGuards, Req } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/auth.guard';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get()
  findAll(@Req() req: any, @Query('page') page?: number, @Query('pageSize') pageSize?: number) {
    const _page = (parseInt(String(page)) || 1);
    const _pageSize = (parseInt(String(pageSize)) || 50);
    return this.notificationsService.findAll(req.organizationId, req.user.sub, _page, _pageSize);
  }

  @Get('unread-count')
  unreadCount(@Req() req: any) {
    return this.notificationsService.unreadCount(req.organizationId, req.user.sub);
  }

  @Post(':id/read')
  markRead(@Param('id') id: string) {
    return this.notificationsService.markRead(id);
  }

  @Post('read-all')
  markAllRead(@Req() req: any) {
    return this.notificationsService.markAllRead(req.organizationId, req.user.sub);
  }
}
