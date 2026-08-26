import { Module } from '@nestjs/common';
import { CorrelationController } from './correlation.controller';
import { CorrelationEngine } from './correlation.service';

@Module({
  controllers: [CorrelationController],
  providers: [CorrelationEngine],
  exports: [CorrelationEngine],
})
export class CorrelationModule {}
