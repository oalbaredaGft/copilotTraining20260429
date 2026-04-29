import { Controller, Get, Inject, Logger, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { EVENT_BUS, type EventBusPort } from '../bus/event-bus.port';
import type { AuthUser, SseChannel } from '@iot/contracts';

const HEARTBEAT_MS = Number(process.env.SSE_HEARTBEAT_MS ?? 15_000);
const VALID_CHANNELS: SseChannel[] = ['metrics', 'status', 'alerts'];

@Controller('sse')
export class SseController {
  private readonly logger = new Logger(SseController.name);

  constructor(@Inject(EVENT_BUS) private readonly bus: EventBusPort) {}

  @Roles('viewer', 'operator', 'admin')
  @Get()
  stream(
    @Req() req: Request,
    @Res() res: Response,
    @CurrentUser() user: AuthUser,
    @Query('channels') channels?: string,
  ): void {
    const requested = (channels?.split(',').map((c) => c.trim()) ?? VALID_CHANNELS).filter(
      (c): c is SseChannel => (VALID_CHANNELS as string[]).includes(c),
    );
    const lastEventId = (req.headers['last-event-id'] as string | undefined) ?? '';

    res.status(200).set({
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders?.();

    const send = (event: string, data: unknown, id?: string): void => {
      if (id) res.write(`id: ${id}\n`);
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    // Initial status frame so the client immediately sees "connected"
    send('status', { type: 'connected', user: user.username, channels: requested, lastEventId });

    const unsubscribers: Array<() => void> = [];

    if (requested.includes('alerts')) {
      unsubscribers.push(
        this.bus.subscribe('alerts.changed', (payload) => {
          send('alerts', payload, payload.alert.alert_id + ':' + payload.alert.updated_at);
        }),
      );
    }

    if (requested.includes('metrics')) {
      unsubscribers.push(
        this.bus.subscribe('events.normalized', (ev) => {
          send('metrics', ev, ev.event_id);
        }),
      );
    }

    const heartbeat = setInterval(() => {
      send('heartbeat', { ts: new Date().toISOString() }, uuid());
    }, HEARTBEAT_MS);

    const cleanup = (): void => {
      clearInterval(heartbeat);
      unsubscribers.forEach((u) => u());
      this.logger.log(`sse closed user=${user.username}`);
    };

    req.on('close', cleanup);
    req.on('aborted', cleanup);

    this.logger.log(`sse open user=${user.username} channels=${requested.join(',')}`);
  }
}
