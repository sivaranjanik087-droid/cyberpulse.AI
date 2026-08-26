import { Controller, Post, Param, UseGuards, Req } from '@nestjs/common';
import { RiskEngine } from './risk.service';
import { JwtAuthGuard, Roles } from '../auth/auth.guard';
import { UserRole } from '@cyberpulse/shared';

@Controller('risk')
@UseGuards(JwtAuthGuard)
export class RiskController {
  constructor(private riskEngine: RiskEngine) {}

  @Post('compute/:incidentId')
  @Roles(UserRole.SECURITY_ADMIN, UserRole.SOC_ANALYST, UserRole.INCIDENT_RESPONDER)
  compute(@Param('incidentId') incidentId: string) {
    return this.riskEngine.computeForIncident(incidentId);
  }
}
