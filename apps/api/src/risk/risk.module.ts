import { Module } from '@nestjs/common';
import { RiskController } from './risk.controller';
import { RiskEngine } from './risk.service';

@Module({
  controllers: [RiskController],
  providers: [RiskEngine],
  exports: [RiskEngine],
})
export class RiskModule {}
