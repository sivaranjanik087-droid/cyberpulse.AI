import { Controller, Get, Post, Param, UseGuards, Req } from '@nestjs/common';
import { SimulationService } from './simulation.service';
import { JwtAuthGuard, Roles } from '../auth/auth.guard';
import { UserRole, SimulationScenario } from '@cyberpulse/shared';

@Controller('simulation')
@UseGuards(JwtAuthGuard)
export class SimulationController {
  constructor(private simulationService: SimulationService) {}

  @Get('scenarios')
  getScenarios() {
    return this.simulationService.getScenarios();
  }

  @Get('status')
  getStatus(@Req() req: any) {
    return this.simulationService.getStatus(req.organizationId);
  }

  @Post('start/:scenarioId')
  @Roles(UserRole.SUPER_ADMIN, UserRole.SECURITY_ADMIN, UserRole.SOC_ANALYST)
  start(@Param('scenarioId') scenarioId: SimulationScenario, @Req() req: any) {
    return this.simulationService.start(scenarioId, req.organizationId, req.user.sub);
  }

  @Post('pause')
  @Roles(UserRole.SUPER_ADMIN, UserRole.SECURITY_ADMIN, UserRole.SOC_ANALYST)
  pause(@Req() req: any) {
    return this.simulationService.pause(req.organizationId);
  }

  @Post('stop')
  @Roles(UserRole.SUPER_ADMIN, UserRole.SECURITY_ADMIN, UserRole.SOC_ANALYST)
  stop(@Req() req: any) {
    return this.simulationService.stop(req.organizationId);
  }
}
