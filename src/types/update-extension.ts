import type {
  ApmJsonValue,
  ApmMigrationArtifactRole,
  ApmMigrationDescriptor,
  ApmProjectionDescriptor,
  ApmProjectScope,
  ApmUpdateProtocolVersion,
} from './update-protocol.js';
import type { ApmUpdateProtocolBlocker } from './update-validation.js';

export interface ApmExtensionArtifactIdentity {
  readonly descriptorDigest: string;
  readonly integrity: string;
  readonly packageName: string;
  readonly role: ApmMigrationArtifactRole;
  readonly version: string;
}

export interface ApmExtensionExecutionContext {
  readonly artifact: ApmExtensionArtifactIdentity;
  readonly owner: string;
  readonly sourceVersion: string;
  readonly targetVersion: string;
}

export interface ApmProjectFileSnapshot {
  readonly exists: boolean;
  readonly path: string;
  readonly content?: string;
  readonly digest?: string;
  readonly encoding?: 'base64' | 'utf8';
}

export interface ApmExtensionProjectReadPort {
  readonly listFilesAsync: (scope: ApmProjectScope) => Promise<readonly ApmProjectFileSnapshot[]>;
  readonly readFileAsync: (path: string) => Promise<ApmProjectFileSnapshot>;
}

export type ApmProjectMutation =
  | {
      readonly afterDigest: string;
      readonly claim: ApmProjectScope;
      readonly content: string;
      readonly encoding: 'base64' | 'utf8';
      readonly id: string;
      readonly kind: 'write-file';
      readonly path: string;
      readonly expectedBeforeDigest?: string;
    }
  | {
      readonly claim: ApmProjectScope;
      readonly id: string;
      readonly kind: 'delete-file';
      readonly path: string;
      readonly expectedBeforeDigest?: string;
    }
  | {
      readonly claim: ApmProjectScope;
      readonly id: string;
      readonly kind: 'remove-json-pointer';
      readonly path: string;
      readonly pointer: string;
      readonly afterDigest?: string;
      readonly expectedBeforeDigest?: string;
    }
  | {
      readonly claim: ApmProjectScope;
      readonly id: string;
      readonly kind: 'set-json-pointer';
      readonly path: string;
      readonly pointer: string;
      readonly value: ApmJsonValue;
      readonly afterDigest?: string;
      readonly expectedBeforeDigest?: string;
    };

export interface ApmExtensionProjectWritePort {
  readonly applyReviewedMutationAsync: (mutationId: string) => Promise<void>;
}

export interface ApmExtensionVerificationResult {
  readonly evidence: readonly string[];
  readonly valid: boolean;
  readonly reason?: string;
}

export interface ApmMigrationPlanResult {
  readonly evidence: readonly string[];
  readonly inputFingerprint: string;
  readonly migrationId: string;
  readonly mutations: readonly ApmProjectMutation[];
}

export interface ApmMigrationExecutionResult {
  readonly appliedMutationIds: readonly string[];
  readonly evidence: readonly string[];
  readonly migrationId: string;
}

export interface ApmMigrationPlanInput {
  readonly context: ApmExtensionExecutionContext;
  readonly descriptor: ApmMigrationDescriptor;
  readonly project: ApmExtensionProjectReadPort;
}

export interface ApmMigrationExecutionInput {
  readonly context: ApmExtensionExecutionContext;
  readonly descriptor: ApmMigrationDescriptor;
  readonly plan: ApmMigrationPlanResult;
  readonly project: ApmExtensionProjectReadPort & ApmExtensionProjectWritePort;
}

export interface ApmMigrationVerificationInput {
  readonly context: ApmExtensionExecutionContext;
  readonly descriptor: ApmMigrationDescriptor;
  readonly plan: ApmMigrationPlanResult;
  readonly project: ApmExtensionProjectReadPort;
}

export interface ApmMigrationHandler {
  readonly id: string;
  readonly executeAsync: (
    input: ApmMigrationExecutionInput,
  ) => Promise<ApmMigrationExecutionResult>;
  readonly planAsync: (input: ApmMigrationPlanInput) => Promise<ApmMigrationPlanResult>;
  readonly verifyAsync: (
    input: ApmMigrationVerificationInput,
  ) => Promise<ApmExtensionVerificationResult>;
}

export type ApmExtensionInvocationResult<T> =
  | {
      readonly blockers: readonly ApmUpdateProtocolBlocker[];
      readonly ok: false;
    }
  | {
      readonly ok: true;
      readonly value: T;
    };

export interface ApmMigrationPlanInvocation {
  readonly context: ApmExtensionExecutionContext;
  readonly extension: unknown;
  readonly migration: ApmMigrationDescriptor;
  readonly project: ApmExtensionProjectReadPort;
}

export interface ApmMigrationExecutionInvocation {
  readonly context: ApmExtensionExecutionContext;
  readonly extension: unknown;
  readonly migration: ApmMigrationDescriptor;
  readonly plan: ApmMigrationPlanResult;
  readonly project: ApmExtensionProjectReadPort & ApmExtensionProjectWritePort;
}

export interface ApmProjectionInspectionResult {
  readonly evidence: readonly string[];
  readonly generatorFingerprint: string;
  readonly inputFingerprint: string;
  readonly projectionId: string;
  readonly state: 'current' | 'stale' | 'unknown';
  readonly reason?: string;
}

export interface ApmProjectionPlanResult {
  readonly evidence: readonly string[];
  readonly generatorFingerprint: string;
  readonly inputFingerprint: string;
  readonly mutations: readonly ApmProjectMutation[];
  readonly projectionId: string;
}

export interface ApmProjectionInput {
  readonly context: ApmExtensionExecutionContext;
  readonly descriptor: ApmProjectionDescriptor;
  readonly project: ApmExtensionProjectReadPort;
}

export interface ApmProjectionMaterializeInput extends ApmProjectionInput {
  readonly plan: ApmProjectionPlanResult;
  readonly project: ApmExtensionProjectReadPort & ApmExtensionProjectWritePort;
}

export interface ApmProjectionHandler {
  readonly id: string;
  readonly inspectAsync: (input: ApmProjectionInput) => Promise<ApmProjectionInspectionResult>;
  readonly materializeAsync: (input: ApmProjectionMaterializeInput) => Promise<void>;
  readonly planAsync: (input: ApmProjectionInput) => Promise<ApmProjectionPlanResult>;
  readonly verifyAsync: (
    input: ApmProjectionMaterializeInput,
  ) => Promise<ApmExtensionVerificationResult>;
}

export interface ApmUpdateExtension {
  readonly descriptorDigest: string;
  readonly migrations: readonly ApmMigrationHandler[];
  readonly projections: readonly ApmProjectionHandler[];
  readonly protocolVersion: ApmUpdateProtocolVersion;
}
