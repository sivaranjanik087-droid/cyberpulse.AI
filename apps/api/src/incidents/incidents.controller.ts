import { Controller, Get, Param, Patch, Post, Body, Query, UseGuards, Req } from '@nestjs/common';
import { IncidentsService } from './incidents.service';
import { JwtAuthGuard, Roles } from '../auth/auth.guard';
import { UserRole } from '@cyberpulse/shared';

@Controller('incidents')
@UseGuards(JwtAuthGuard)
export class IncidentsController {
  constructor(private incidentsService: IncidentsService) {}

  @Get()
  findAll(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
    @Query('status') status?: string,
    @Query('severity') severity?: string,
    @Query('classification') classification?: string,
  ) {
    const _page = (parseInt(String(page)) || 1);
    const _pageSize = (parseInt(String(pageSize)) || 50);
    return this.incidentsService.findAll(req.organizationId, _page, _pageSize, { status, severity, classification });
  }

  @Get('metrics')
  getMetrics(@Req() req: any) {
    return this.incidentsService.getMetrics(req.organizationId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.incidentsService.findOne(id);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() body: { status: string }, @Req() req: any) {
    return this.incidentsService.updateStatus(id, body.status, req.user.sub);
  }

  @Patch(':id/assign')
  @Roles(UserRole.SECURITY_ADMIN, UserRole.SOC_ANALYST)
  assign(@Param('id') id: string, @Body() body: { assignedToId: string }) {
    return this.incidentsService.assign(id, body.assignedToId);
  }

  @Post(':id/notes')
  addNote(@Param('id') id: string, @Body() body: { content: string }, @Req() req: any) {
    return this.incidentsService.addNote(id, body.content, req.user.sub, req.user.email);
  }
}
