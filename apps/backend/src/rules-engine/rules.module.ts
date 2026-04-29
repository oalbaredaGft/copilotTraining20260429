import { Module } from '@nestjs/common';
import { AlertsModule } from '../alerts/alerts.module';
import { RulesEngineService } from './rules-engine.service';

@Module({
  imports: [AlertsModule],
  providers: [RulesEngineService],
})
export class RulesModule {}
