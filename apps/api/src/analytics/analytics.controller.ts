import { Controller, Get, Query, UseGuards, Req } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/auth.guard';

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get('dashboard')
  getDashboard(@Req() req: any) {
    return this.analyticsService.getDashboardMetrics(req.organizationId);
  }

  @Get('top-risky')
  getTopRisky(@Req() req: any) {
    return this.analyticsService.getTopRiskyEntities(req.organizationId);
  }

  @Get('ai-summary')
  getAiSummary(@Req() req: any) {
    return this.analyticsService.getAiSecuritySummary(req.organizationId);
  }

  @Get('soc-metrics')
  getSocMetrics(@Req() req: any) {
    return this.analyticsService.getSocMetrics(req.organizationId);
  }

  @Get('ai-metrics')
  getAiMetrics(@Req() req: any) {
    return this.analyticsService.getAiMetrics(req.organizationId);
  }

  @Get('event-trends')
  getEventTrends(@Req() req: any, @Query('days') days?: number) {
    return this.analyticsService.getEventTrends(req.organizationId, days);
  }

  @Get('risk-distribution')
  getRiskDistribution(@Req() req: any) {
    return this.analyticsService.getRiskDistribution(req.organizationId);
  }
}
