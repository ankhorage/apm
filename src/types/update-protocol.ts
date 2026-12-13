export type ApmUpdateProtocolVersion = 1;

export type ApmUpdateDescriptorSchemaVersion = 1;

export type ApmJsonValue =
  | boolean
  | null
  | number
  | readonly ApmJsonValue[]
  | string
  | { readonly [key: string]: ApmJsonValue };

export interface ApmPackageUpdateMetadata {
  readonly descriptor: string;
  readonly protocolVersion: ApmUpdateProtocolVersion;
}

export interface ApmUpdateOwnerIdentity {
  readonly name: string;
  readonly version: string;
}

export interface ApmSupportedSourceHistory {
  readonly mode: 'automatic' | 'no-migration';
  readonly sourceRange: string;
  readonly stateRevision?: string;
}

export interface ApmUnsupportedSourceHistory {
  readonly reason: string;
  readonly sourceRange: string;
  readonly nextAction?: string;
}

export interface ApmUpdateHistoryDescriptor {
  readonly downgrade: 'manual' | 'unsupported';
  readonly supported: readonly ApmSupportedSourceHistory[];
  readonly unsupported: readonly ApmUnsupportedSourceHistory[];
}

export interface ApmCompatibilityConstraint {
  readonly kind: 'framework' | 'host' | 'node' | 'package';
  readonly name: string;
  readonly range: string;
  readonly reason?: string;
}

export interface ApmMigrationSource {
  readonly packageRange: string;
  readonly stateRevision?: string;
}

export interface ApmMigrationTarget {
  readonly packageVersion: string;
  readonly stateRevision?: string;
}

export type ApmMigrationArtifactRole = 'intermediate' | 'source' | 'target';

export interface ApmMigrationImplementation {
  readonly artifact: ApmMigrationArtifactRole;
  readonly version?: string;
}

export interface ApmMigrationPrerequisite {
  readonly migrationId: string;
  readonly owner: string;
}

export type ApmProjectScope =
  | {
      readonly kind: 'dynamic';
      readonly scope: string;
    }
  | {
      readonly kind: 'file';
      readonly path: string;
    }
  | {
      readonly kind: 'json-pointer';
      readonly path: string;
      readonly pointer: string;
    };

export type ApmMigrationSideEffect =
  'external-service' | 'manual' | 'package-installation' | 'package-manifest' | 'project-files';

export interface ApmMigrationVerificationRequirement {
  readonly description: string;
  readonly kind: 'extension' | 'manual';
  readonly key?: string;
}

export interface ApmMigrationRecoveryDescriptor {
  readonly idempotent: boolean;
  readonly restartable: boolean;
  readonly reversible: boolean;
  readonly reverseMigrationId?: string;
}

export interface ApmMigrationDescriptor {
  readonly affectedScopes: readonly ApmProjectScope[];
  readonly checksum: string;
  readonly from: ApmMigrationSource;
  readonly id: string;
  readonly implementation: ApmMigrationImplementation;
  readonly phase: 'post-install' | 'pre-install';
  readonly prerequisites: readonly ApmMigrationPrerequisite[];
  readonly recovery: ApmMigrationRecoveryDescriptor;
  readonly sideEffects: readonly ApmMigrationSideEffect[];
  readonly to: ApmMigrationTarget;
  readonly verification: readonly ApmMigrationVerificationRequirement[];
}

export interface ApmProjectionDescriptor {
  readonly claims: readonly ApmProjectScope[];
  readonly id: string;
  readonly requiresExtension: boolean;
  readonly reason?: string;
}

export type ApmReleaseRequirementEffectKind =
  'backend-prerequisite' | 'manual-review' | 'native-binary' | 'web-rebuild' | 'web-redeploy';

export interface ApmReleaseRequirementEffect {
  readonly evidence: readonly string[];
  readonly kind: ApmReleaseRequirementEffectKind;
  readonly reason: string;
  readonly requirement: 'not-required' | 'required' | 'unknown';
}

export interface ApmOtaEligibilityEffect {
  readonly eligibility: 'eligible' | 'not-eligible' | 'unknown';
  readonly evidence: readonly string[];
  readonly kind: 'ota-eligibility';
  readonly reason: string;
}

export type ApmReleaseEffect = ApmOtaEligibilityEffect | ApmReleaseRequirementEffect;

export interface ApmUpdateDescriptor {
  readonly compatibility: readonly ApmCompatibilityConstraint[];
  readonly effects: readonly ApmReleaseEffect[];
  readonly history: ApmUpdateHistoryDescriptor;
  readonly migrations: readonly ApmMigrationDescriptor[];
  readonly owner: ApmUpdateOwnerIdentity;
  readonly projections: readonly ApmProjectionDescriptor[];
  readonly protocolVersion: ApmUpdateProtocolVersion;
  readonly schemaVersion: ApmUpdateDescriptorSchemaVersion;
  readonly extension?: {
    readonly export: string;
  };
}
