/**
 * Mock IoT producer: genera eventos sintéticos contra POST /api/events/ingest.
 * Reemplaza adaptadores reales (HTTP/MQTT) en el MVP.
 *
 * Uso: npm run simulate:events -- [--api http://localhost:3000] [--user operator]
 */
import { v4 as uuid } from 'uuid';

interface Args {
  api: string;
  user: string;
  password: string;
  intervalMs: number;
}

function parseArgs(): Args {
  const args = process.argv.slice(2);
  const get = (k: string, d: string): string => {
    const i = args.indexOf(`--${k}`);
    return i >= 0 && args[i + 1] ? args[i + 1] : d;
  };
  return {
    api: get('api', process.env.API_URL ?? 'http://localhost:3000'),
    user: get('user', 'operator'),
    password: get('password', 'operator'),
    intervalMs: Number(get('interval', String(process.env.SIMULATOR_INTERVAL_MS ?? 2000))),
  };
}

const DEVICES = ['dev-001', 'dev-002', 'dev-003'];
const TYPES = ['temperature.read', 'battery.read', 'status.heartbeat'];

function pick<T>(xs: T[]): T {
  return xs[Math.floor(Math.random() * xs.length)] as T;
}

function buildPayload(eventType: string): Record<string, unknown> {
  switch (eventType) {
    case 'temperature.read':
      // mostly safe, sometimes spikes above 75
      return { value: Math.random() < 0.3 ? 70 + Math.random() * 30 : 30 + Math.random() * 30 };
    case 'battery.read':
      return { value: Math.random() < 0.3 ? Math.random() * 20 : 30 + Math.random() * 70 };
    default:
      return { ok: true };
  }
}

async function main(): Promise<void> {
  const cfg = parseArgs();
  console.log(`[sim] login as ${cfg.user} on ${cfg.api}`);
  const loginRes = await fetch(`${cfg.api}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: cfg.user, password: cfg.password }),
  });
  if (!loginRes.ok) {
    console.error('[sim] login failed', loginRes.status, await loginRes.text());
    process.exit(1);
  }
  const { token } = (await loginRes.json()) as { token: string };
  console.log(`[sim] token acquired, emitting events every ${cfg.intervalMs}ms`);

  const tick = async (): Promise<void> => {
    const event_type = pick(TYPES);
    const ev = {
      event_id: uuid(),
      device_id: pick(DEVICES),
      event_type,
      source: 'mock-iot-simulator',
      payload: buildPayload(event_type),
      occurred_at: new Date().toISOString(),
    };
    try {
      const r = await fetch(`${cfg.api}/api/events/ingest`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify(ev),
      });
      if (!r.ok) console.warn('[sim] ingest failed', r.status, await r.text());
      else console.log(`[sim] -> ${ev.event_type} ${ev.device_id} ${JSON.stringify(ev.payload)}`);
    } catch (err) {
      console.warn('[sim] error', err);
    }
  };

  setInterval(() => void tick(), cfg.intervalMs);
  await tick();
}

void main();
