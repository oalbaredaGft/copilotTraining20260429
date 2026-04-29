import type { Alert, IotEvent } from '@iot/contracts';

export type BusTopic = 'events.normalized' | 'alerts.changed';

export interface BusPayloads {
  'events.normalized': IotEvent;
  'alerts.changed': { alert: Alert; reason: 'created' | 'updated' };
}

export type BusHandler<T extends BusTopic> = (payload: BusPayloads[T]) => void | Promise<void>;

export interface EventBusPort {
  publish<T extends BusTopic>(topic: T, payload: BusPayloads[T]): void;
  subscribe<T extends BusTopic>(topic: T, handler: BusHandler<T>): () => void;
}

export const EVENT_BUS = Symbol('EVENT_BUS');
