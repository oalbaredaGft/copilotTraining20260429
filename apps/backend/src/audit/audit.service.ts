import { Injectable } from '@nestjs/common';
import { v4 as uuid } from 'uuid';
import type { AlertStatus, AuditEntry } from '@iot/contracts';

@Injectable()
export class AuditService {
  private readonly entries: AuditEntry[] = [];

  record(input: {
    entity_id: string;
    user_id: string;
    action: 'ack' | 'resolve' | 'silence';
    old_status: AlertStatus;
    new_status: AlertStatus;
    message?: string;
  }): AuditEntry {
    const entry: AuditEntry = {
      audit_id: uuid(),
      entity_type: 'alert',
      entity_id: input.entity_id,
      user_id: input.user_id,
      action: input.action,
      old_status: input.old_status,
      new_status: input.new_status,
      message: input.message,
      created_at: new Date().toISOString(),
    };
    this.entries.push(entry);
    return entry;
  }

  listFor(entity_id: string): AuditEntry[] {
    return this.entries.filter((e) => e.entity_id === entity_id);
  }
}
