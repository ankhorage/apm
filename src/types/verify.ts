import type { ApmApplyJournal } from './apply.js';
import type { ApmPlanResult, ApmPlanStep } from './plan.js';
import type { ApmStatusDiagnostic, ApmStatusFinding, ApmStatusResult } from './status.js';
import type { ApmReleaseEffect } from './update-protocol.js';

export interface ApmVerifyInput {
  readonly operationId: string;
  readonly rootPath: string;
}

export type ApmVerifyCheckStatus = 'failed' | 'passed' | 'skipped' | 'unknown';

export type ApmVerifyCheckKind =
  'dependency-state' | 'migration' | 'operation' | 'projection' | 'validation';

export interface ApmVerifyCheckResult {
  readonly evidence: readonly string[];
  readonly id: string;
  readonly kind: ApmVerifyCheckKind;
  readonly status: ApmVerifyCheckStatus;
  readonly nextAction?: string;
  readonly reason?: string;
}

export interface ApmVerifyJournalPort {
  readonly readAsync: (
    rootPath: string,
    operationId: string,
  ) => Promise<ApmApplyJournal | undefined>;
}

export interface ApmVerifyStatusPort {
  readonly inspectStatusAsync: (rootPath: string) => Promise<ApmStatusResult>;
}

export interface ApmVerifyStepPort {
  readonly verifyAsync: (input: {
    readonly journal: ApmApplyJournal;
    readonly plan: ApmPlanResult;
    readonly status: ApmStatusResult;
    readonly step: ApmPlanStep;
  }) => Promise<readonly ApmVerifyCheckResult[]>;
}

export interface ApmVerifyPorts {
  readonly journal: ApmVerifyJournalPort;
  readonly status: ApmVerifyStatusPort;
  readonly step: ApmVerifyStepPort;
}

export interface ApmVerifyResult {
  readonly checks: readonly ApmVerifyCheckResult[];
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly findings: readonly ApmStatusFinding[];
  readonly followUp: readonly ApmReleaseEffect[];
  readonly operation: 'verify';
  readonly operationId: string;
  readonly rootPath: string;
  readonly schemaVersion: 1;
  readonly verified: boolean;
  readonly planId?: string;
}
