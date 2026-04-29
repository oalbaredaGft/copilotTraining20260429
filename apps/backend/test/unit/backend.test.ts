import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import type { INestApplication } from '@nestjs/common';
import { MockAuthProvider } from '../../src/auth/mock-auth.provider';
import { AlertsService } from '../../src/alerts/alerts.service';

async function bootstrap(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix('api');
  await app.init();
  return app;
}

test('rules engine: temperature above threshold creates a critical alert (and dedups)', async () => {
  const app = await bootstrap();
  try {
    const auth = app.get(MockAuthProvider);
    const alerts = app.get(AlertsService, { strict: false });
    const tokenInfo = auth.login('operator', 'operator');
    assert.ok(tokenInfo);

    const server = app.getHttpServer();
    await app.listen(0);
    const ingest = async (value: number): Promise<number> => {
      const res = await fetch(
        `http://127.0.0.1:${(server.address() as { port: number }).port}/api/events/ingest`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${tokenInfo!.token}`,
          },
          body: JSON.stringify({
            device_id: 'dev-test',
            event_type: 'temperature.read',
            source: 'unit-test',
            payload: { value },
            occurred_at: new Date().toISOString(),
          }),
        },
      );
      return res.status;
    };

    const s1 = await ingest(95);
    assert.equal(s1, 202);
    const s2 = await ingest(96); // dedup window should suppress new alert
    assert.equal(s2, 202);

    // wait microtask flush
    await new Promise((r) => setTimeout(r, 50));

    const list = alerts.list({});
    const critical = list.filter((a) => a.severity === 'critical' && a.device_id === 'dev-test');
    assert.equal(critical.length, 1, 'only one critical alert due to dedup');
  } finally {
    await app.close();
  }
});

test('alerts service: invalid transition is rejected', async () => {
  const app = await bootstrap();
  try {
    const alerts = app.get(AlertsService, { strict: false });
    const created = alerts.createOrDedup({
      device_id: 'dev-x',
      rule_id: 'r/v1',
      severity: 'warning',
      title: 't',
      description: 'd',
      dedup_key: 'dev-x:t:warning',
      occurred_at: new Date().toISOString(),
    });
    assert.ok(created);
    const user = { user_id: 'u', username: 'op', role: 'operator' as const };
    const resolved = alerts.resolve(created!.alert_id, user);
    assert.equal(resolved.status, 'resolved');
    assert.throws(() => alerts.ack(created!.alert_id, user));
  } finally {
    await app.close();
  }
});

test('rbac: viewer cannot ack', async () => {
  const app = await bootstrap();
  await app.listen(0);
  try {
    const auth = app.get(MockAuthProvider);
    const alerts = app.get(AlertsService, { strict: false });
    const created = alerts.createOrDedup({
      device_id: 'dev-rbac',
      rule_id: 'r/v1',
      severity: 'info',
      title: 't',
      description: 'd',
      dedup_key: 'dev-rbac:t:info',
      occurred_at: new Date().toISOString(),
    })!;
    const viewer = auth.login('viewer', 'viewer')!;
    const port = (app.getHttpServer().address() as { port: number }).port;
    const res = await fetch(`http://127.0.0.1:${port}/api/alerts/${created.alert_id}/ack`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${viewer.token}`,
      },
      body: '{}',
    });
    assert.equal(res.status, 403);
  } finally {
    await app.close();
  }
});

test('auth: missing token returns 401 on protected endpoint', async () => {
  const app = await bootstrap();
  await app.listen(0);
  try {
    const port = (app.getHttpServer().address() as { port: number }).port;
    const res = await fetch(`http://127.0.0.1:${port}/api/alerts`);
    assert.equal(res.status, 401);
  } finally {
    await app.close();
  }
});
