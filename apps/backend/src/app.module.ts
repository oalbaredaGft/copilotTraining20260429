import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { EventsModule } from './events/events.module';
import { AlertsModule } from './alerts/alerts.module';
import { RulesModule } from './rules-engine/rules.module';
import { SseModule } from './sse/sse.module';
import { BusModule } from './bus/bus.module';
import { AuditModule } from './audit/audit.module';
import { HealthController } from './health.controller';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';

@Module({
  imports: [
    BusModule,
    AuthModule,
    AuditModule,
    AlertsModule,
    RulesModule,
    EventsModule,
    SseModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
