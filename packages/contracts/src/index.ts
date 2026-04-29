import { z } from 'zod';

export const SCHEMA_VERSION = 'v1' as const;

export const Severity = z.enum(['info', 'warning', 'critical']);
export type Severity = z.infer<typeof Severity>;

export const AlertStatus = z.enum(['new', 'acknowledged', 'resolved', 'silenced']);
export type AlertStatus = z.infer<typeof AlertStatus>;

export const Role = z.enum(['viewer', 'operator', 'admin']);
export type Role = z.infer<typeof Role>;

export const SseChannel = z.enum(['metrics', 'status', 'alerts']);
export type SseChannel = z.infer<typeof SseChannel>;

/** Canonical IoT event - matches ARCHITECTURE 7.2 */
export const EventSchema = z.object({
  event_id: z.string().uuid(),
  device_id: z.string().min(1),
  event_type: z.string().min(1),
  source: z.string().min(1),
  payload: z.record(z.unknown()).default({}),
  occurred_at: z.string().datetime(),
  received_at: z.string().datetime(),
  schema_version: z.literal(SCHEMA_VERSION),
});
export type IotEvent = z.infer<typeof EventSchema>;

/** Ingestion input (server fills event_id, received_at, schema_version if missing) */
export const EventIngestSchema = z.object({
  event_id: z.string().uuid().optional(),
  device_id: z.string().min(1),
  event_type: z.string().min(1),
  source: z.string().min(1),
  payload: z.record(z.unknown()).optional(),
  occurred_at: z.string().datetime().optional(),
});
export type EventIngestInput = z.infer<typeof EventIngestSchema>;

/** Canonical alert - matches ARCHITECTURE 7.3 */
export const AlertSchema = z.object({
  alert_id: z.string().uuid(),
  device_id: z.string().min(1),
  rule_id: z.string().min(1),
  severity: Severity,
  status: AlertStatus,
  title: z.string().min(1),
  description: z.string(),
  dedup_key: z.string().min(1),
  occurred_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  schema_version: z.literal(SCHEMA_VERSION),
});
export type Alert = z.infer<typeof AlertSchema>;

export const AuditEntrySchema = z.object({
  audit_id: z.string().uuid(),
  entity_type: z.literal('alert'),
  entity_id: z.string(),
  user_id: z.string(),
  action: z.enum(['ack', 'resolve', 'silence']),
  old_status: AlertStatus,
  new_status: AlertStatus,
  message: z.string().optional(),
  created_at: z.string().datetime(),
});
export type AuditEntry = z.infer<typeof AuditEntrySchema>;

export const AlertActionBodySchema = z.object({
  message: z.string().max(500).optional(),
});
export type AlertActionBody = z.infer<typeof AlertActionBodySchema>;

export const SilenceBodySchema = z.object({
  duration_minutes: z.number().int().positive().max(60 * 24),
  message: z.string().max(500).optional(),
});

/** SSE message envelope */
export interface SseMessage<T = unknown> {
  id: string;
  event: SseChannel | 'heartbeat';
  data: T;
  retry?: number;
}

/** Auth */
export const LoginBodySchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export interface AuthUser {
  user_id: string;
  username: string;
  role: Role;
}

export const ALERT_TRANSITIONS: Record<AlertStatus, AlertStatus[]> = {
  new: ['acknowledged', 'resolved', 'silenced'],
  acknowledged: ['resolved', 'silenced'],
  silenced: ['acknowledged', 'resolved'],
  resolved: [],
};
