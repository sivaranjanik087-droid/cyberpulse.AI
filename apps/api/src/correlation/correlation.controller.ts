import { Controller, Get, UseGuards, Req } from '@nestjs/common';
import { CorrelationEngine } from './correlation.service';
import { JwtAuthGuard, Roles } from '../auth/auth.guard';
import { UserRole } from '@cyberpulse/shared';

@Controller('correlation')
@UseGuards(JwtAuthGuard)
export class CorrelationController {
  constructor(private correlationEngine: CorrelationEngine) {}

  @Get('rules')
  @Roles(UserRole.SUPER_ADMIN, UserRole.SECURITY_ADMIN, UserRole.SOC_ANALYST)
  getRules(@Req() req: any) {
    return this.correlationEngine.getRules(req.organizationId);
  }
}
