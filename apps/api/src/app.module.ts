import { Module, OnModuleInit } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { DevicesModule } from './devices/devices.module';
import { EventsModule } from './events/events.module';
import { BehaviorModule } from './behavior/behavior.module';
import { AnomalyModule } from './anomaly/anomaly.module';
import { CorrelationModule } from './correlation/correlation.module';
import { IncidentsModule } from './incidents/incidents.module';
import { RiskModule } from './risk/risk.module';
import { ResponseModule } from './response/response.module';
import { AuditModule } from './audit/audit.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { IntelModule } from './intel/intel.module';
import { SimulationModule } from './simulation/simulation.module';
import { NotificationsModule } from './notifications/notifications.module';
import { CopilotModule } from './copilot/copilot.module';
import { RealtimeModule } from './realtime/realtime.module';
import { HealthModule } from './health/health.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { EventBusModule } from './event-bus/event-bus.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    PrismaModule,
    EventBusModule,
    AuthModule,
    UsersModule,
    DevicesModule,
    EventsModule,
    BehaviorModule,
    AnomalyModule,
    CorrelationModule,
    IncidentsModule,
    RiskModule,
    ResponseModule,
    AuditModule,
    AnalyticsModule,
    IntelModule,
    SimulationModule,
    NotificationsModule,
    CopilotModule,
    RealtimeModule,
    HealthModule,
    OrganizationsModule,
  ],
})
export class AppModule implements OnModuleInit {
  onModuleInit() {
    console.log('CyberPulse API modules initialized');
  }
}
