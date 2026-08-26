import { Module, forwardRef } from '@nestjs/common';
import { SimulationController } from './simulation.controller';
import { SimulationService } from './simulation.service';
import { EventsModule } from '../events/events.module';
import { AnomalyModule } from '../anomaly/anomaly.module';
import { CorrelationModule } from '../correlation/correlation.module';
import { RiskModule } from '../risk/risk.module';
import { ResponseModule } from '../response/response.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    EventsModule,
    AnomalyModule,
    CorrelationModule,
    RiskModule,
    ResponseModule,
    NotificationsModule,
    AuditModule,
  ],
  controllers: [SimulationController],
  providers: [SimulationService],
  exports: [SimulationService],
})
export class SimulationModule {}
