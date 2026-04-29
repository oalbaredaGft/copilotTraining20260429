import type { IotEvent, Severity } from '@iot/contracts';

export interface RuleResult {
  matched: boolean;
  severity: Severity;
  title: string;
  description: string;
  /** dedup_key compuesto por dispositivo + tipo + severidad por defecto */
  dedup_key: string;
}

export interface Rule {
  id: string;
  version: number;
  description: string;
  evaluate(ev: IotEvent): RuleResult | null;
}
