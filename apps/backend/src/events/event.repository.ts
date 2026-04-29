import { Injectable } from '@nestjs/common';
import type { IotEvent } from '@iot/contracts';

const MAX_EVENTS = 5000;

@Injectable()
export class InMemoryEventRepository {
  private readonly events: IotEvent[] = [];

  save(ev: IotEvent): void {
    this.events.push(ev);
    if (this.events.length > MAX_EVENTS) this.events.shift();
  }

  query(filter: {
    from?: string;
    to?: string;
    device_id?: string;
    event_type?: string;
    limit?: number;
  }): IotEvent[] {
    const limit = filter.limit ?? 200;
    return this.events
      .filter((e) => !filter.device_id || e.device_id === filter.device_id)
      .filter((e) => !filter.event_type || e.event_type === filter.event_type)
      .filter((e) => !filter.from || e.occurred_at >= filter.from)
      .filter((e) => !filter.to || e.occurred_at <= filter.to)
      .slice(-limit)
      .reverse();
  }
}
