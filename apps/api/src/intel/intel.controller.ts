import { Controller, Get, Post, Param, Body, Query, UseGuards, Req } from '@nestjs/common';
import { IntelService } from './intel.service';
import { JwtAuthGuard, Roles } from '../auth/auth.guard';
import { UserRole } from '@cyberpulse/shared';

@Controller('intel')
@UseGuards(JwtAuthGuard)
export class IntelController {
  constructor(private intelService: IntelService) {}

  @Get()
  findAll(@Req() req: any, @Query('page') page?: number, @Query('pageSize') pageSize?: number) {
    return this.intelService.findAll(req.organizationId, page, pageSize);
  }

  @Get('lookup/:ip')
  lookup(@Req() req: any, @Param('ip') ip: string) {
    return this.intelService.lookup(req.organizationId, ip);
  }
}
