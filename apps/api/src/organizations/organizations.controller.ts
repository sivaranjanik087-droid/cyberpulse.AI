import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { JwtAuthGuard, Roles } from '../auth/auth.guard';
import { UserRole } from '@cyberpulse/shared';

@Controller('organizations')
@UseGuards(JwtAuthGuard)
@Roles(UserRole.SUPER_ADMIN)
export class OrganizationsController {
  constructor(private orgsService: OrganizationsService) {}

  @Get()
  findAll() {
    return this.orgsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.orgsService.findOne(id);
  }
}
