import { Injectable, Logger } from '@nestjs/common';
import type { BusHandler, BusTopic, EventBusPort, BusPayloads } from './event-bus.port';

/**
 * InMemoryEventBus: implementación mock por defecto del broker.
 * Cumple semántica at-least-once del MVP sin requerir Redis/Kafka externos.
 */
@Injectable()
export class InMemoryEventBus implements EventBusPort {
  private readonly logger = new Logger(InMemoryEventBus.name);
  private readonly handlers = new Map<BusTopic, Set<BusHandler<BusTopic>>>();

  publish<T extends BusTopic>(topic: T, payload: BusPayloads[T]): void {
    const set = this.handlers.get(topic);
    if (!set) return;
    for (const handler of set) {
      Promise.resolve()
        .then(() => (handler as BusHandler<T>)(payload))
        .catch((err) => this.logger.error(`handler error topic=${topic} err=${String(err)}`));
    }
  }

  subscribe<T extends BusTopic>(topic: T, handler: BusHandler<T>): () => void {
    let set = this.handlers.get(topic);
    if (!set) {
      set = new Set();
      this.handlers.set(topic, set);
    }
    set.add(handler as BusHandler<BusTopic>);
    return () => set?.delete(handler as BusHandler<BusTopic>);
  }
}
