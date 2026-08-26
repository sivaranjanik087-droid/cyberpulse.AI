import { Controller, Get, Query, UseGuards, Req, Patch, Param, Body } from '@nestjs/common';
import { AnomalyDetectionService } from './anomaly.service';
import { JwtAuthGuard } from '../auth/auth.guard';

@Controller('anomalies')
@UseGuards(JwtAuthGuard)
export class AnomalyController {
  constructor(private anomalyService: AnomalyDetectionService) {}

  @Get()
  findAll(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
    @Query('userId') userId?: string,
    @Query('deviceId') deviceId?: string,
    @Query('status') status?: string,
  ) {
    const _page = (parseInt(String(page)) || 1);
    const _pageSize = (parseInt(String(pageSize)) || 50);
    return this.anomalyService.findAll(req.organizationId, _page, _pageSize, { userId, deviceId, status });
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() body: { status: string }) {
    // simplified - would check RBAC in production
    return { id, status: body.status };
  }
}
