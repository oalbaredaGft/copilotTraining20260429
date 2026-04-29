import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { v4 as uuid } from 'uuid';
import {
  EventIngestSchema,
  EventSchema,
  SCHEMA_VERSION,
  type EventIngestInput,
  type IotEvent,
} from '@iot/contracts';
import { EVENT_BUS, type EventBusPort } from '../bus/event-bus.port';
import { InMemoryEventRepository } from './event.repository';

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    private readonly repo: InMemoryEventRepository,
    @Inject(EVENT_BUS) private readonly bus: EventBusPort,
  ) {}

  ingest(input: unknown): IotEvent {
    const parsed = EventIngestSchema.safeParse(input);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'invalid_event',
        cause: parsed.error.flatten(),
      });
    }
    const normalized = this.normalize(parsed.data);
    const validated = EventSchema.parse(normalized);
    this.repo.save(validated);
    this.bus.publish('events.normalized', validated);
    this.logger.log(
      `event ingested id=${validated.event_id} device=${validated.device_id} type=${validated.event_type}`,
    );
    return validated;
  }

  history(filter: {
    from?: string;
    to?: string;
    device_id?: string;
    event_type?: string;
  }): IotEvent[] {
    return this.repo.query(filter);
  }

  private normalize(input: EventIngestInput): IotEvent {
    const now = new Date().toISOString();
    return {
      event_id: input.event_id ?? uuid(),
      device_id: input.device_id,
      event_type: input.event_type,
      source: input.source,
      payload: input.payload ?? {},
      occurred_at: input.occurred_at ?? now,
      received_at: now,
      schema_version: SCHEMA_VERSION,
    };
  }
}
