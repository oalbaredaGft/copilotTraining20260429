import type { IotEvent } from '@iot/contracts';
import type { Rule } from './rule.types';

const TEMP_THRESHOLD = 75;
const BATTERY_THRESHOLD = 15;

export const seedRules: Rule[] = [
  {
    id: 'rule.temp.high',
    version: 1,
    description: `Temperatura > ${TEMP_THRESHOLD}C`,
    evaluate(ev: IotEvent) {
      if (ev.event_type !== 'temperature.read') return null;
      const value = Number((ev.payload as { value?: unknown }).value ?? NaN);
      if (!Number.isFinite(value) || value <= TEMP_THRESHOLD) return null;
      const severity = value > 90 ? 'critical' : 'warning';
      return {
        matched: true,
        severity,
        title: `Temperatura alta en ${ev.device_id}`,
        description: `Valor=${value}C supera umbral ${TEMP_THRESHOLD}C`,
        dedup_key: `${ev.device_id}:temperature.high:${severity}`,
      };
    },
  },
  {
    id: 'rule.battery.low',
    version: 1,
    description: `Batería < ${BATTERY_THRESHOLD}%`,
    evaluate(ev: IotEvent) {
      if (ev.event_type !== 'battery.read') return null;
      const value = Number((ev.payload as { value?: unknown }).value ?? NaN);
      if (!Number.isFinite(value) || value >= BATTERY_THRESHOLD) return null;
      const severity = value < 5 ? 'critical' : 'warning';
      return {
        matched: true,
        severity,
        title: `Batería baja en ${ev.device_id}`,
        description: `Nivel=${value}% bajo umbral ${BATTERY_THRESHOLD}%`,
        dedup_key: `${ev.device_id}:battery.low:${severity}`,
      };
    },
  },
];
