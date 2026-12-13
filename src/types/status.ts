import type { ProjectInspection } from '@ankhorage/project-detector/types';

export type ApmStatusCurrency = 'current' | 'outdated' | 'unknown';

export type ApmStatusAvailabilityMode = 'offline' | 'refresh';

export type ApmPackageManagerName = 'bun' | 'npm' | 'pnpm' | 'yarn';

export type ApmDependencyKind =
  'dependency' | 'development' | 'optional' | 'peer' | 'peer-optional';

export type ApmInstallationState = 'absent' | 'present' | 'unknown';

export type ApmProjectionState = 'current' | 'not-applicable' | 'stale' | 'unknown';

export type ApmMigrationState = 'current' | 'not-applicable' | 'pending' | 'unknown';

export type ApmStatusFindingCode =
  | 'availability-unknown'
  | 'constraint-blocked'
  | 'declared-changed'
  | 'direct-update'
  | 'host-update'
  | 'install-absent'
  | 'lock-stale'
  | 'migration-pending'
  | 'projection-stale'
  | 'transitive-update';

export interface ApmStatusInput {
  readonly rootPath: string;
  readonly availability?: ApmStatusAvailabilityMode;
  readonly hostPackages?: readonly ApmStatusHostPackage[];
}

export interface ApmStatusHostPackage {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly declaredRange?: string;
}

export interface ApmStatusDiagnosticScope {
  readonly kind:
    'host' | 'install-root' | 'migration' | 'package' | 'project' | 'projection' | 'registry';
  readonly id?: string;
  readonly path?: string;
}

export interface ApmStatusDiagnostic {
  readonly code: string;
  readonly evidence: readonly string[];
  readonly reason: string;
  readonly scope: ApmStatusDiagnosticScope;
  readonly severity: 'error' | 'info' | 'warning';
  readonly nextAction?: string;
}

export interface ApmStatusFinding {
  readonly code: ApmStatusFindingCode;
  readonly evidence: readonly string[];
  readonly reason: string;
  readonly scope: ApmStatusDiagnosticScope;
  readonly nextAction?: string;
}

export interface ApmStatusLanguage {
  readonly id: string;
  readonly score: number;
  readonly sourceRoots: readonly string[];
}

export interface ApmStatusProjectSummary {
  readonly buildTools: readonly string[];
  readonly languages: readonly ApmStatusLanguage[];
  readonly packageCount: number;
  readonly packageManagers: readonly string[];
  readonly traits: readonly string[];
  readonly workspaceCount: number;
}

export interface ApmStatusProjectInspectionPort {
  readonly inspectProjectAsync: (rootPath: string) => Promise<ProjectInspection>;
}

export interface ApmDependencyDeclaration {
  readonly kind: ApmDependencyKind;
  readonly name: string;
  readonly ownerPath: string;
  readonly range: string;
  readonly resolvedPackageId?: string;
}

export interface ApmLockedDependencyEdge {
  readonly name: string;
  readonly requested: string;
  readonly packageId?: string;
}

export interface ApmLockedPackageEvidence {
  readonly dependencies: readonly ApmLockedDependencyEdge[];
  readonly id: string;
  readonly name: string;
  readonly optional: boolean;
  readonly source: 'file' | 'git' | 'registry' | 'unknown' | 'workspace';
  readonly location?: string;
  readonly peerContext?: string;
  readonly version?: string;
}

export interface ApmInstalledPackageEvidence {
  readonly packageId: string;
  readonly source:
    'bun-store' | 'node-modules' | 'pnp-data' | 'pnpm-store' | 'unknown' | 'yarn-state';
  readonly state: ApmInstallationState;
  readonly location?: string;
  readonly reason?: string;
  readonly version?: string;
}

export interface ApmPackageManagerEvidence {
  readonly state: 'conflict' | 'selected' | 'unknown';
  readonly name?: ApmPackageManagerName;
  readonly source?: 'lockfile' | 'package-manager-field' | 'project-detector';
  readonly version?: string;
}

export interface ApmLockfileEvidence {
  readonly evidence: readonly string[];
  readonly state: 'conflict' | 'missing' | 'supported' | 'unsupported';
  readonly format?: string;
  readonly path?: string;
  readonly version?: string;
}

export interface ApmInstallRootInventory {
  readonly complete: boolean;
  readonly declarations: readonly ApmDependencyDeclaration[];
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly id: string;
  readonly installedPackages: readonly ApmInstalledPackageEvidence[];
  readonly lockedPackages: readonly ApmLockedPackageEvidence[];
  readonly lockfile: ApmLockfileEvidence;
  readonly manager: ApmPackageManagerEvidence;
  readonly packagePaths: readonly string[];
  readonly rootPath: string;
  readonly linker?: string;
}

export interface ApmDependencyInventory {
  readonly complete: boolean;
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly roots: readonly ApmInstallRootInventory[];
}

export interface ApmStatusDependencyInventoryPort {
  readonly inspectDependencyInventoryAsync: (input: {
    readonly inspection: ProjectInspection;
  }) => Promise<ApmDependencyInventory>;
}

export interface ApmAvailabilityRequest {
  readonly name: string;
  readonly packageId: string;
  readonly role: 'application' | 'host';
  readonly currentVersion?: string;
  readonly declaredRange?: string;
  readonly source?: ApmLockedPackageEvidence['source'];
}

export interface ApmPackageAvailabilityEvidence {
  readonly name: string;
  readonly packageId: string;
  readonly state: 'known' | 'not-applicable' | 'unknown';
  readonly checkedAt?: string;
  readonly compatibleVersion?: string;
  readonly latestVersion?: string;
  readonly reason?: string;
  readonly registry?: string;
}

export interface ApmAvailabilityEvidence {
  readonly complete: boolean;
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly packages: readonly ApmPackageAvailabilityEvidence[];
}

export interface ApmStatusAvailabilityPort {
  readonly queryAvailabilityAsync: (input: {
    readonly mode: ApmStatusAvailabilityMode;
    readonly packages: readonly ApmAvailabilityRequest[];
    readonly rootPath: string;
  }) => Promise<ApmAvailabilityEvidence>;
}

export interface ApmExtensionObservation {
  readonly evidence: readonly string[];
  readonly migration: ApmMigrationState;
  readonly projection: ApmProjectionState;
  readonly nextAction?: string;
  readonly owner?: string;
  readonly packageId?: string;
  readonly reason?: string;
}

export interface ApmExtensionEvidence {
  readonly complete: boolean;
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly observations: readonly ApmExtensionObservation[];
  readonly state: 'available' | 'unavailable';
}

export interface ApmStatusExtensionEvidencePort {
  readonly inspectExtensionEvidenceAsync: (input: {
    readonly inventory: ApmDependencyInventory;
    readonly rootPath: string;
  }) => Promise<ApmExtensionEvidence>;
}

export interface ApmStatusPorts {
  readonly availability: ApmStatusAvailabilityPort;
  readonly dependencyInventory: ApmStatusDependencyInventoryPort;
  readonly projectInspection: ApmStatusProjectInspectionPort;
  readonly extensions?: ApmStatusExtensionEvidencePort;
}

export interface ApmStatusDependency {
  readonly availability: ApmPackageAvailabilityEvidence;
  readonly dependencyPaths: readonly (readonly string[])[];
  readonly direct: boolean;
  readonly findings: readonly ApmStatusFinding[];
  readonly installed: ApmInstalledPackageEvidence;
  readonly installRootId: string;
  readonly name: string;
  readonly packageId: string;
  readonly declaration?: ApmDependencyDeclaration;
  readonly lockedVersion?: string;
}

export interface ApmStatusHostPackageResult extends ApmStatusHostPackage {
  readonly availability: ApmPackageAvailabilityEvidence;
  readonly findings: readonly ApmStatusFinding[];
}

export interface ApmStatusResult {
  readonly complete: boolean;
  readonly currency: ApmStatusCurrency;
  readonly dependencies: readonly ApmStatusDependency[];
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly extensions: ApmExtensionEvidence;
  readonly findings: readonly ApmStatusFinding[];
  readonly hosts: readonly ApmStatusHostPackageResult[];
  readonly installRoots: readonly ApmInstallRootInventory[];
  readonly operation: 'status';
  readonly project: ApmStatusProjectSummary;
  readonly rootPath: string;
  readonly schemaVersion: 2;
}
