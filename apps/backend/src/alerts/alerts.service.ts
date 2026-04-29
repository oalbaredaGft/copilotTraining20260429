import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { v4 as uuid } from 'uuid';
import {
  ALERT_TRANSITIONS,
  SCHEMA_VERSION,
  type Alert,
  type AlertStatus,
  type AuthUser,
  type Severity,
} from '@iot/contracts';
import { InMemoryAlertRepository } from './alert.repository';
import { AuditService } from '../audit/audit.service';
import { EVENT_BUS, type EventBusPort } from '../bus/event-bus.port';

const DEDUP_WINDOW_MS = Number(process.env.DEDUP_WINDOW_MS ?? 5 * 60 * 1000);

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(
    private readonly repo: InMemoryAlertRepository,
    private readonly audit: AuditService,
    @Inject(EVENT_BUS) private readonly bus: EventBusPort,
  ) {}

  /**
   * Crea o reutiliza una alerta según `dedup_key` y ventana de deduplicación.
   * Retorna `null` si la alerta fue deduplicada (no debe re-emitirse a SSE).
   */
  createOrDedup(input: {
    device_id: string;
    rule_id: string;
    severity: Severity;
    title: string;
    description: string;
    dedup_key: string;
    occurred_at: string;
  }): Alert | null {
    const existing = this.repo.findActiveByDedupKey(input.dedup_key, DEDUP_WINDOW_MS);
    if (existing) {
      this.logger.log(`alert deduplicated dedup_key=${input.dedup_key} alert_id=${existing.alert_id}`);
      return null;
    }
    const alert: Alert = {
      alert_id: uuid(),
      device_id: input.device_id,
      rule_id: input.rule_id,
      severity: input.severity,
      status: 'new',
      title: input.title,
      description: input.description,
      dedup_key: input.dedup_key,
      occurred_at: input.occurred_at,
      updated_at: new Date().toISOString(),
      schema_version: SCHEMA_VERSION,
    };
    this.repo.save(alert);
    this.bus.publish('alerts.changed', { alert, reason: 'created' });
    return alert;
  }

  list(filter: { status?: AlertStatus; severity?: Severity; device_id?: string }): Alert[] {
    return this.repo.list(filter);
  }

  ack(id: string, user: AuthUser, message?: string): Alert {
    return this.transition(id, 'acknowledged', 'ack', user, message);
  }

  resolve(id: string, user: AuthUser, message?: string): Alert {
    return this.transition(id, 'resolved', 'resolve', user, message);
  }

  silence(id: string, user: AuthUser, message?: string): Alert {
    return this.transition(id, 'silenced', 'silence', user, message);
  }

  private transition(
    id: string,
    next: AlertStatus,
    action: 'ack' | 'resolve' | 'silence',
    user: AuthUser,
    message?: string,
  ): Alert {
    const current = this.repo.getById(id);
    if (!current) throw new NotFoundException('alert_not_found');
    const allowed = ALERT_TRANSITIONS[current.status];
    if (!allowed.includes(next)) {
      throw new BadRequestException({
        code: 'invalid_transition',
        from: current.status,
        to: next,
      });
    }
    const updated: Alert = {
      ...current,
      status: next,
      updated_at: new Date().toISOString(),
    };
    this.repo.update(updated);
    this.audit.record({
      entity_id: id,
      user_id: user.user_id,
      action,
      old_status: current.status,
      new_status: next,
      message,
    });
    this.bus.publish('alerts.changed', { alert: updated, reason: 'updated' });
    this.logger.log(
      `alert ${action} id=${id} by=${user.username} ${current.status}->${next}`,
    );
    return updated;
  }
}
