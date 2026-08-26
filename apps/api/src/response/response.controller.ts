import { Controller, Get, Post, Body, Query, UseGuards, Req } from '@nestjs/common';
import { ResponseService } from './response.service';
import { JwtAuthGuard, Roles } from '../auth/auth.guard';
import { UserRole, ResponseActionType } from '@cyberpulse/shared';

@Controller('response')
@UseGuards(JwtAuthGuard)
export class ResponseController {
  constructor(private responseService: ResponseService) {}

  @Post('execute')
  @Roles(UserRole.SUPER_ADMIN, UserRole.SECURITY_ADMIN, UserRole.SOC_ANALYST, UserRole.INCIDENT_RESPONDER)
  execute(@Req() req: any, @Body() body: {
    incidentId?: string;
    type: ResponseActionType;
    targetEntity: string;
  }) {
    return this.responseService.executeAction({
      organizationId: req.organizationId,
      incidentId: body.incidentId,
      type: body.type,
      targetEntity: body.targetEntity,
      initiatedById: req.user.sub,
      initiatedByEmail: req.user.email,
      initiatedByRole: req.user.role,
    });
  }

  @Get('actions')
  getActions(@Req() req: any, @Query('incidentId') incidentId?: string) {
    return this.responseService.getActions(req.organizationId, incidentId);
  }

  @Get('policies')
  @Roles(UserRole.SUPER_ADMIN, UserRole.SECURITY_ADMIN)
  getPolicies(@Req() req: any) {
    return this.responseService.getPolicies(req.organizationId);
  }

  @Post('policies')
  @Roles(UserRole.SUPER_ADMIN, UserRole.SECURITY_ADMIN)
  createPolicy(@Req() req: any, @Body() body: any) {
    return this.responseService.createPolicy(req.organizationId, body);
  }
}
