import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { EventsService } from './events.service';
import { Roles } from '../auth/roles.decorator';
import type { IotEvent } from '@iot/contracts';

@Controller()
export class EventsController {
  constructor(private readonly events: EventsService) {}

  /**
   * Ingestion endpoint. Cualquier usuario autenticado puede publicar eventos
   * en el MVP (la fuente IoT real se mockea con `simulate-events` CLI o este endpoint).
   */
  @Roles('viewer', 'operator', 'admin')
  @Post('events/ingest')
  @HttpCode(202)
  ingest(@Body() body: unknown): IotEvent {
    return this.events.ingest(body);
  }

  @Roles('viewer', 'operator', 'admin')
  @Get('events/history')
  history(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('device_id') device_id?: string,
    @Query('event_type') event_type?: string,
  ): { items: IotEvent[]; count: number } {
    const items = this.events.history({ from, to, device_id, event_type });
    return { items, count: items.length };
  }
}
