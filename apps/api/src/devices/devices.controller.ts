import { Controller, Get, Param, Query, UseGuards, Req } from '@nestjs/common';
import { DevicesService } from './devices.service';
import { JwtAuthGuard } from '../auth/auth.guard';

@Controller('devices')
@UseGuards(JwtAuthGuard)
export class DevicesController {
  constructor(private devicesService: DevicesService) {}

  @Get()
  findAll(@Req() req: any, @Query('page') page?: number, @Query('pageSize') pageSize?: number) {
    const _page = (parseInt(String(page)) || 1);
    const _pageSize = (parseInt(String(pageSize)) || 50);
    return this.devicesService.findAll(req.organizationId, _page, _pageSize);
  }

  @Get('risk-top')
  getRiskTop(@Req() req: any, @Query('limit') limit?: number) {
    return this.devicesService.getRiskTopN(req.organizationId, limit);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.devicesService.findOne(id);
  }
}
