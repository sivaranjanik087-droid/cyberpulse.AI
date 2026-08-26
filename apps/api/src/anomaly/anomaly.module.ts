import { Module } from '@nestjs/common';
import { AnomalyController } from './anomaly.controller';
import { AnomalyDetectionService } from './anomaly.service';
import { BehaviorModule } from '../behavior/behavior.module';

@Module({
  imports: [BehaviorModule],
  controllers: [AnomalyController],
  providers: [AnomalyDetectionService],
  exports: [AnomalyDetectionService],
})
export class AnomalyModule {}
