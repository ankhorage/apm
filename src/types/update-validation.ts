import type {
  ApmMigrationDescriptor,
  ApmPackageUpdateMetadata,
  ApmUpdateDescriptor,
} from './update-protocol.js';

export type ApmUpdateProtocolBlockerCode =
  | 'protocol.artifact-integrity-required'
  | 'protocol.downgrade-unsupported'
  | 'protocol.duplicate-migration-id'
  | 'protocol.duplicate-projection-id'
  | 'protocol.extension-binding-mismatch'
  | 'protocol.extension-required'
  | 'protocol.extension-result-invalid'
  | 'protocol.history-ambiguous'
  | 'protocol.history-overlap'
  | 'protocol.history-unsupported'
  | 'protocol.intermediate-version-required'
  | 'protocol.intermediate-version-unexpected'
  | 'protocol.invalid-descriptor'
  | 'protocol.invalid-descriptor-path'
  | 'protocol.invalid-extension-export'
  | 'protocol.invalid-package-metadata'
  | 'protocol.invalid-project-scope'
  | 'protocol.invalid-version-range'
  | 'protocol.migration-checksum-changed'
  | 'protocol.migration-history-checksum-mismatch'
  | 'protocol.migration-path-ambiguous'
  | 'protocol.migration-path-missing'
  | 'protocol.migration-prerequisite-cycle'
  | 'protocol.migration-prerequisite-missing'
  | 'protocol.ota-evidence-required'
  | 'protocol.owner-mismatch'
  | 'protocol.projection-ownership-conflict'
  | 'protocol.reversible-migration-missing-reverse'
  | 'protocol.unsupported-schema'
  | 'protocol.unsupported-version';

export interface ApmUpdateProtocolBlocker {
  readonly code: ApmUpdateProtocolBlockerCode;
  readonly evidence: readonly string[];
  readonly reason: string;
  readonly scope: {
    readonly kind:
      | 'descriptor'
      | 'effect'
      | 'extension'
      | 'history'
      | 'migration'
      | 'package-metadata'
      | 'projection';
    readonly id?: string;
  };
  readonly nextAction?: string;
}

export interface ApmPackageUpdateMetadataValidationResult {
  readonly blockers: readonly ApmUpdateProtocolBlocker[];
  readonly valid: boolean;
  readonly metadata?: ApmPackageUpdateMetadata;
}

export interface ApmUpdateDescriptorValidationInput {
  readonly descriptor: unknown;
  readonly expectedOwner?: {
    readonly name: string;
    readonly version: string;
  };
  readonly previousDescriptors?: readonly ApmUpdateDescriptor[];
  readonly relatedDescriptors?: readonly ApmUpdateDescriptor[];
}

export interface ApmUpdateDescriptorValidationResult {
  readonly blockers: readonly ApmUpdateProtocolBlocker[];
  readonly valid: boolean;
  readonly descriptor?: ApmUpdateDescriptor;
}

export interface ApmCompletedMigrationEvidence {
  readonly checksum: string;
  readonly id: string;
}

export interface ApmMigrationPathInput {
  readonly descriptor: ApmUpdateDescriptor;
  readonly sourceVersion: string;
  readonly targetVersion: string;
  readonly completedMigrations?: readonly ApmCompletedMigrationEvidence[];
  readonly sourceStateRevision?: string;
}

export interface ApmMigrationPathResult {
  readonly blockers: readonly ApmUpdateProtocolBlocker[];
  readonly migrations: readonly ApmMigrationDescriptor[];
  readonly noMigrationRequired: boolean;
  readonly supported: boolean;
}
