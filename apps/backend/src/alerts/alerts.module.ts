import { Module } from '@nestjs/common';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';
import { InMemoryAlertRepository } from './alert.repository';

@Module({
  controllers: [AlertsController],
  providers: [AlertsService, InMemoryAlertRepository],
  exports: [AlertsService],
})
export class AlertsModule {}
