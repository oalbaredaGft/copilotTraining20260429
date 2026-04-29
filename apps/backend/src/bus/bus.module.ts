import { Global, Module } from '@nestjs/common';
import { EVENT_BUS } from './event-bus.port';
import { InMemoryEventBus } from './in-memory-event-bus';

/**
 * BusModule: el adapter por defecto es InMemoryEventBus (mock).
 * En el futuro: si EVENT_BUS_DRIVER=redis, sustituir por RedisStreamsEventBus.
 */
@Global()
@Module({
  providers: [
    InMemoryEventBus,
    { provide: EVENT_BUS, useExisting: InMemoryEventBus },
  ],
  exports: [EVENT_BUS],
})
export class BusModule {}
