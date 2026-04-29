import { useEffect, useMemo, useState } from 'react';
import { api, session } from './api';
import { useSse } from './use-sse';
import type { Alert, AlertStatus, AuthUser, IotEvent, Severity } from '@iot/contracts';

const CHANNELS = ['alerts', 'metrics', 'status'];

export function App(): JSX.Element {
  const [user, setUser] = useState<AuthUser | null>(session.user);
  if (!user) return <Login onLoggedIn={(u) => setUser(u)} />;
  return <Dashboard user={user} onLogout={() => { session.clear(); setUser(null); }} />;
}

function Login({ onLoggedIn }: { onLoggedIn: (u: AuthUser) => void }): JSX.Element {
  const [username, setUsername] = useState('operator');
  const [password, setPassword] = useState('operator');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      const r = await api.login(username, password);
      session.save(r);
      onLoggedIn(r.user);
    } catch (err) {
      setError((err as Error).message);
    } finally { setLoading(false); }
  }

  return (
    <div className="login">
      <h2>IoT Monitoring MVP</h2>
      <p className="muted">Mock auth. Usuarios: viewer/viewer · operator/operator · admin/admin</p>
      <form onSubmit={submit}>
        <div className="row">
          <input className="input" placeholder="usuario" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="row">
          <input className="input" type="password" placeholder="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn primary" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
        {error && <div className="error">{error}</div>}
      </form>
    </div>
  );
}

function Dashboard({ user, onLogout }: { user: AuthUser; onLogout: () => void }): JSX.Element {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [events, setEvents] = useState<IotEvent[]>([]);
  const [filter, setFilter] = useState<{ status?: AlertStatus; severity?: Severity; device_id?: string }>({});

  // Initial load
  useEffect(() => {
    api.listAlerts(filter as Record<string, string>).then((r) => setAlerts(r.items)).catch(() => {});
  }, [filter.status, filter.severity, filter.device_id]);

  const sseStatus = useSse(session.token, CHANNELS, {
    onAlert: (data) => {
      const payload = data as { alert: Alert; reason: 'created' | 'updated' };
      setAlerts((prev) => {
        const idx = prev.findIndex((a) => a.alert_id === payload.alert.alert_id);
        if (idx >= 0) {
          const copy = prev.slice();
          copy[idx] = payload.alert;
          return copy;
        }
        return [payload.alert, ...prev];
      });
    },
    onMetric: (data) => {
      const ev = data as IotEvent;
      setEvents((prev) => [ev, ...prev].slice(0, 50));
    },
  });

  const filteredAlerts = useMemo(() => {
    return alerts
      .filter((a) => !filter.status || a.status === filter.status)
      .filter((a) => !filter.severity || a.severity === filter.severity)
      .filter((a) => !filter.device_id || a.device_id.includes(filter.device_id));
  }, [alerts, filter]);

  const canMutate = user.role === 'operator' || user.role === 'admin';

  return (
    <div className="app">
      <div className="topbar">
        <div className="row">
          <h1>IoT Monitoring · MVP</h1>
          <span className="badge">{user.role}</span>
          <span className="muted">{user.username}</span>
        </div>
        <div className="row">
          <ConnectionStatus status={sseStatus} />
          <button className="btn" onClick={onLogout}>Salir</button>
        </div>
      </div>

      <div className="main">
        <section className="panel">
          <h2>Alertas</h2>
          <div className="row" style={{ marginBottom: 12 }}>
            <select className="select" value={filter.status ?? ''} onChange={(e) => setFilter({ ...filter, status: (e.target.value || undefined) as AlertStatus | undefined })}>
              <option value="">status: todos</option>
              <option value="new">new</option>
              <option value="acknowledged">acknowledged</option>
              <option value="resolved">resolved</option>
              <option value="silenced">silenced</option>
            </select>
            <select className="select" value={filter.severity ?? ''} onChange={(e) => setFilter({ ...filter, severity: (e.target.value || undefined) as Severity | undefined })}>
              <option value="">severity: todos</option>
              <option value="info">info</option>
              <option value="warning">warning</option>
              <option value="critical">critical</option>
            </select>
            <input className="input" placeholder="device_id" value={filter.device_id ?? ''} onChange={(e) => setFilter({ ...filter, device_id: e.target.value || undefined })} />
          </div>

          {filteredAlerts.length === 0 && <div className="muted">Sin alertas con los filtros actuales.</div>}
          {filteredAlerts.map((a) => (
            <div className="alert" key={a.alert_id}>
              <span className={`sev ${a.severity}`}>{a.severity}</span>
              <div>
                <div><strong>{a.title}</strong></div>
                <div className="muted">{a.device_id} · {a.status} · {new Date(a.updated_at).toLocaleString()}</div>
              </div>
              <div className="row">
                <button className="btn" disabled={!canMutate || a.status === 'resolved' || a.status === 'acknowledged'} onClick={() => api.ack(a.alert_id).catch(() => {})}>Ack</button>
                <button className="btn" disabled={!canMutate || a.status === 'resolved' || a.status === 'silenced'} onClick={() => api.silence(a.alert_id).catch(() => {})}>Silenciar</button>
                <button className="btn primary" disabled={!canMutate || a.status === 'resolved'} onClick={() => api.resolve(a.alert_id).catch(() => {})}>Resolver</button>
              </div>
            </div>
          ))}
        </section>

        <section className="panel">
          <h2>Eventos en vivo (canal metrics)</h2>
          {events.length === 0 && <div className="muted">Esperando eventos... ejecuta `npm run simulate:events` en otra terminal.</div>}
          {events.map((ev) => (
            <div key={ev.event_id} className="event">
              <span className="muted">{new Date(ev.occurred_at).toLocaleTimeString()}</span>
              {' · '}
              <strong>{ev.event_type}</strong>
              {' · '}
              {ev.device_id}
              {' · '}
              {JSON.stringify(ev.payload)}
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

function ConnectionStatus({ status }: { status: 'connecting' | 'connected' | 'reconnecting' | 'disconnected' }): JSX.Element {
  return (
    <div className="status">
      <span className={`dot ${status}`} />
      <span>{status}</span>
    </div>
  );
}
