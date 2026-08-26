import { Controller, Get, Param, Patch, Body, Query, UseGuards, Req } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard, Roles } from '../auth/auth.guard';
import { UserRole } from '@cyberpulse/shared';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  findAll(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    const _page = (parseInt(String(page)) || 1);
    const _pageSize = (parseInt(String(pageSize)) || 50);
    return this.usersService.findAll(req.organizationId, _page, _pageSize);
  }

  @Get('risk-top')
  getRiskTop(@Req() req: any, @Query('limit') limit?: number) {
    return this.usersService.getRiskTopN(req.organizationId, limit);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.SECURITY_ADMIN)
  update(@Param('id') id: string, @Body() body: { status?: string; role?: string; department?: string; jobTitle?: string }) {
    return this.usersService.update(id, body);
  }
}
