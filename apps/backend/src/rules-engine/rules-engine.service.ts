import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import type { IotEvent } from '@iot/contracts';
import { EVENT_BUS, type EventBusPort } from '../bus/event-bus.port';
import { AlertsService } from '../alerts/alerts.service';
import { seedRules } from './seed-rules';
import type { Rule } from './rule.types';

@Injectable()
export class RulesEngineService implements OnModuleInit {
  private readonly logger = new Logger(RulesEngineService.name);
  private readonly rules: Rule[] = seedRules;

  constructor(
    @Inject(EVENT_BUS) private readonly bus: EventBusPort,
    private readonly alerts: AlertsService,
  ) {}

  onModuleInit(): void {
    this.bus.subscribe('events.normalized', (ev) => this.process(ev));
    this.logger.log(`rules engine started with ${this.rules.length} rule(s)`);
  }

  private process(ev: IotEvent): void {
    for (const rule of this.rules) {
      const r = rule.evaluate(ev);
      if (!r || !r.matched) continue;
      this.alerts.createOrDedup({
        device_id: ev.device_id,
        rule_id: `${rule.id}@v${rule.version}`,
        severity: r.severity,
        title: r.title,
        description: r.description,
        dedup_key: r.dedup_key,
        occurred_at: ev.occurred_at,
      });
    }
  }
}
