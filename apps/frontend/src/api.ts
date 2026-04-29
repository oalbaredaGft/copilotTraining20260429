import type { Alert, AuthUser } from '@iot/contracts';

const API_BASE = '/api';

export interface LoginResult {
  token: string;
  user: AuthUser;
}

const tokenKey = 'iot.token';
const userKey = 'iot.user';

export const session = {
  get token(): string | null {
    return localStorage.getItem(tokenKey);
  },
  get user(): AuthUser | null {
    const raw = localStorage.getItem(userKey);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  },
  save(r: LoginResult): void {
    localStorage.setItem(tokenKey, r.token);
    localStorage.setItem(userKey, JSON.stringify(r.user));
  },
  clear(): void {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
  },
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(session.token ? { authorization: `Bearer ${session.token}` } : {}),
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  login(username: string, password: string): Promise<LoginResult> {
    return request<LoginResult>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },
  listAlerts(filter: { status?: string; severity?: string; device_id?: string }): Promise<{
    items: Alert[];
    count: number;
  }> {
    const q = new URLSearchParams();
    if (filter.status) q.set('status', filter.status);
    if (filter.severity) q.set('severity', filter.severity);
    if (filter.device_id) q.set('device_id', filter.device_id);
    const qs = q.toString();
    return request(`/alerts${qs ? `?${qs}` : ''}`);
  },
  ack(id: string): Promise<Alert> {
    return request(`/alerts/${id}/ack`, { method: 'PATCH', body: '{}' });
  },
  resolve(id: string): Promise<Alert> {
    return request(`/alerts/${id}/resolve`, { method: 'PATCH', body: '{}' });
  },
  silence(id: string): Promise<Alert> {
    return request(`/alerts/${id}/silence`, { method: 'PATCH', body: '{}' });
  },
};
