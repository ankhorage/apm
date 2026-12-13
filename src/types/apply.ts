import type {
  ApmPlanBlocker,
  ApmPlanExecutorIdentity,
  ApmPlanResult,
  ApmPlanStep,
} from './plan.js';
import type { ApmStatusDiagnostic, ApmStatusResult } from './status.js';

export interface ApmApplyPermissions {
  readonly externalEffects: boolean;
  readonly lifecycleScripts: boolean;
  readonly ownerCode: boolean;
}

export type ApmApplyInput =
  | {
      readonly mode: 'resume';
      readonly operationId: string;
      readonly permissions: ApmApplyPermissions;
      readonly rootPath: string;
    }
  | {
      readonly mode: 'start';
      readonly permissions: ApmApplyPermissions;
      readonly plan: ApmPlanResult;
    };

export type ApmApplyJournalStatus =
  'cancelled' | 'completed' | 'failed' | 'recovery-required' | 'running';

export type ApmApplyStepState =
  | 'cancelled'
  | 'committed'
  | 'effect-observed'
  | 'effect-started'
  | 'failed'
  | 'intended'
  | 'pending'
  | 'recovery-required';

export interface ApmApplyFailure {
  readonly code: string;
  readonly evidence: readonly string[];
  readonly reason: string;
  readonly nextAction?: string;
}

export interface ApmApplyStepJournal {
  readonly attempts: number;
  readonly evidence: readonly string[];
  readonly state: ApmApplyStepState;
  readonly stepId: string;
  readonly updatedAt: string;
  readonly failure?: ApmApplyFailure;
}

export interface ApmApplyJournal {
  readonly createdAt: string;
  readonly operationId: string;
  readonly permissions: ApmApplyPermissions;
  readonly plan: ApmPlanResult;
  readonly rootPath: string;
  readonly schemaVersion: 1;
  readonly status: ApmApplyJournalStatus;
  readonly steps: readonly ApmApplyStepJournal[];
  readonly updatedAt: string;
  readonly failure?: ApmApplyFailure;
}

export interface ApmApplyLockIdentity {
  readonly acquiredAt: string;
  readonly hostname: string;
  readonly operationId: string;
  readonly pid: number;
  readonly planId: string;
  readonly schemaVersion: 1;
}

export type ApmApplyLockAcquireResult =
  | {
      readonly lock: ApmApplyLockIdentity;
      readonly reason: string;
      readonly state: 'conflict' | 'stale';
    }
  | {
      readonly lock: ApmApplyLockIdentity;
      readonly state: 'acquired';
    };

export interface ApmApplyStepObservation {
  readonly evidence: readonly string[];
  readonly state: 'conflict' | 'pending' | 'satisfied' | 'unknown';
  readonly reason?: string;
}

export interface ApmApplyStepExecutionResult {
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly evidence: readonly string[];
  readonly state: 'completed' | 'failed' | 'unknown';
  readonly failure?: ApmApplyFailure;
}

export type ApmApplyBlockerCode =
  | 'apply.cancelled'
  | 'apply.executor-incompatible'
  | 'apply.journal-invalid'
  | 'apply.lock-conflict'
  | 'apply.operation-not-found'
  | 'apply.output-mismatch'
  | 'apply.permission-required'
  | 'apply.plan-incomplete'
  | 'apply.plan-stale'
  | 'apply.precondition-changed'
  | 'apply.prerequisite-incomplete'
  | 'apply.recovery-required'
  | 'apply.step-failed';

export interface ApmApplyBlocker {
  readonly code: ApmApplyBlockerCode;
  readonly evidence: readonly string[];
  readonly reason: string;
  readonly scope: {
    readonly kind: 'host' | 'operation' | 'project' | 'step';
    readonly id?: string;
    readonly path?: string;
  };
  readonly nextAction?: string;
}

export interface ApmApplyClockPort {
  readonly nowIso: () => string;
}

export interface ApmApplyOperationIdPort {
  readonly createOperationId: () => string;
}

export interface ApmApplyLockPort {
  readonly acquireAsync: (input: {
    readonly operationId: string;
    readonly planId: string;
    readonly resume: boolean;
    readonly rootPath: string;
  }) => Promise<ApmApplyLockAcquireResult>;
  readonly recoverStaleAsync: (input: {
    readonly operationId: string;
    readonly planId: string;
    readonly rootPath: string;
    readonly stale: ApmApplyLockIdentity;
  }) => Promise<ApmApplyLockAcquireResult>;
  readonly releaseAsync: (rootPath: string, operationId: string) => Promise<void>;
}

export interface ApmApplyJournalPort {
  readonly createAsync: (journal: ApmApplyJournal) => Promise<void>;
  readonly readAsync: (
    rootPath: string,
    operationId: string,
  ) => Promise<ApmApplyJournal | undefined>;
  readonly writeAsync: (journal: ApmApplyJournal) => Promise<void>;
}

export interface ApmApplyStatusPort {
  readonly inspectStatusAsync: (rootPath: string) => Promise<ApmStatusResult>;
}

export interface ApmApplyPlanValidationPort {
  readonly validateAsync: (input: {
    readonly executor: ApmPlanExecutorIdentity;
    readonly plan: ApmPlanResult;
    readonly status: ApmStatusResult;
  }) => Promise<readonly ApmPlanBlocker[]>;
}

export interface ApmApplyExecutorIdentityPort {
  readonly current: () => ApmPlanExecutorIdentity;
}

export interface ApmApplyStepPort {
  readonly executeAsync: (input: {
    readonly journal: ApmApplyJournal;
    readonly step: ApmPlanStep;
  }) => Promise<ApmApplyStepExecutionResult>;
  readonly observeAsync: (input: {
    readonly journal: ApmApplyJournal;
    readonly step: ApmPlanStep;
  }) => Promise<ApmApplyStepObservation>;
  readonly rollbackAsync: (input: {
    readonly journal: ApmApplyJournal;
    readonly step: ApmPlanStep;
  }) => Promise<ApmApplyStepExecutionResult>;
}

export interface ApmApplyProgressEvent {
  readonly message: string;
  readonly operationId: string;
  readonly state: ApmApplyJournalStatus | ApmApplyStepState;
  readonly stepId?: string;
}

export interface ApmApplyProgressPort {
  readonly publishAsync: (event: ApmApplyProgressEvent) => Promise<void>;
}

export interface ApmApplyCancellationPort {
  readonly isCancellationRequestedAsync: (operationId: string) => Promise<boolean>;
}

export interface ApmApplyPorts {
  readonly clock: ApmApplyClockPort;
  readonly executor: ApmApplyExecutorIdentityPort;
  readonly journal: ApmApplyJournalPort;
  readonly lock: ApmApplyLockPort;
  readonly operationId: ApmApplyOperationIdPort;
  readonly planValidation: ApmApplyPlanValidationPort;
  readonly status: ApmApplyStatusPort;
  readonly step: ApmApplyStepPort;
  readonly cancellation?: ApmApplyCancellationPort;
  readonly progress?: ApmApplyProgressPort;
}

export type ApmApplyResultStatus =
  'blocked' | 'cancelled' | 'completed' | 'failed' | 'recovery-required';

export interface ApmApplyResult {
  readonly blockers: readonly ApmApplyBlocker[];
  readonly complete: boolean;
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly operation: 'apply';
  readonly operationId: string;
  readonly rootPath: string;
  readonly schemaVersion: 1;
  readonly status: ApmApplyResultStatus;
  readonly journal?: ApmApplyJournal;
  readonly planId?: string;
}
