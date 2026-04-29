import { Injectable } from '@nestjs/common';
import type { Alert, AlertStatus, Severity } from '@iot/contracts';

@Injectable()
export class InMemoryAlertRepository {
  private readonly alerts = new Map<string, Alert>();
  /** dedup_key -> alert_id */
  private readonly dedupIndex = new Map<string, { alert_id: string; created_at: number }>();

  save(alert: Alert): void {
    this.alerts.set(alert.alert_id, alert);
    this.dedupIndex.set(alert.dedup_key, {
      alert_id: alert.alert_id,
      created_at: Date.parse(alert.occurred_at),
    });
  }

  update(alert: Alert): void {
    this.alerts.set(alert.alert_id, alert);
  }

  getById(id: string): Alert | undefined {
    return this.alerts.get(id);
  }

  findActiveByDedupKey(dedup_key: string, windowMs: number): Alert | undefined {
    const ref = this.dedupIndex.get(dedup_key);
    if (!ref) return undefined;
    if (Date.now() - ref.created_at > windowMs) return undefined;
    const a = this.alerts.get(ref.alert_id);
    if (!a) return undefined;
    if (a.status === 'resolved') return undefined;
    return a;
  }

  list(filter: {
    status?: AlertStatus;
    severity?: Severity;
    device_id?: string;
  }): Alert[] {
    return [...this.alerts.values()]
      .filter((a) => !filter.status || a.status === filter.status)
      .filter((a) => !filter.severity || a.severity === filter.severity)
      .filter((a) => !filter.device_id || a.device_id === filter.device_id)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }
}
