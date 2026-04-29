import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventSchema, AlertSchema, ALERT_TRANSITIONS } from '../src/index';

test('EventSchema accepts canonical event', () => {
  const ev = {
    event_id: '00000000-0000-4000-8000-000000000001',
    device_id: 'dev-1',
    event_type: 'temperature.read',
    source: 'sim',
    payload: { value: 42 },
    occurred_at: '2026-04-29T12:00:00.000Z',
    received_at: '2026-04-29T12:00:01.000Z',
    schema_version: 'v1',
  };
  assert.doesNotThrow(() => EventSchema.parse(ev));
});

test('EventSchema rejects missing schema_version', () => {
  assert.throws(() =>
    EventSchema.parse({
      event_id: '00000000-0000-4000-8000-000000000001',
      device_id: 'd',
      event_type: 't',
      source: 's',
      occurred_at: '2026-04-29T12:00:00.000Z',
      received_at: '2026-04-29T12:00:01.000Z',
    } as unknown),
  );
});

test('AlertSchema requires dedup_key and severity', () => {
  assert.throws(() =>
    AlertSchema.parse({
      alert_id: '00000000-0000-4000-8000-000000000002',
      device_id: 'd',
      rule_id: 'r',
      status: 'new',
      title: 't',
      description: '',
      occurred_at: '2026-04-29T12:00:00.000Z',
      updated_at: '2026-04-29T12:00:00.000Z',
      schema_version: 'v1',
    } as unknown),
  );
});

test('Alert transitions: resolved is terminal', () => {
  assert.deepEqual(ALERT_TRANSITIONS.resolved, []);
  assert.ok(ALERT_TRANSITIONS.new.includes('acknowledged'));
});
