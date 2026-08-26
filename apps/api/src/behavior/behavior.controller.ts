import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { BehaviorService } from './behavior.service';
import { JwtAuthGuard } from '../auth/auth.guard';

@Controller('behavior')
@UseGuards(JwtAuthGuard)
export class BehaviorController {
  constructor(private behaviorService: BehaviorService) {}

  @Get('profile/:userId')
  getProfile(@Param('userId') userId: string) {
    return this.behaviorService.getProfile(userId);
  }
}
