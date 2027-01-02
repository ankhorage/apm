import type { ApmPlanStepExecution } from './plan-execution.js';
import type { ApmResolutionPolicy } from './resolution.js';
import type { ApmProjectStatusPort } from './status-project.js';
import type {
  ApmLockedPackageEvidence,
  ApmPackageManagerName,
  ApmStatusAvailabilityMode,
  ApmStatusDiagnostic,
  ApmStatusFinding,
  ApmStatusResult,
} from './status.js';
import type { ApmReleaseEffect } from './update-protocol.js';

export type ApmPlanDependencyUpdateMode = 'maximal' | 'none' | 'safe' | 'selected';

export interface ApmPlanPackageSelector {
  readonly name: string;
  readonly installRootId?: string;
  readonly ownerPath?: string;
  readonly packageId?: string;
}

export type ApmPlanTargetSelection =
  | { readonly kind: 'compatible' }
  | {
      readonly kind: 'latest';
      readonly allowPrerelease?: boolean;
      readonly manifestRange?: string;
    }
  | {
      readonly kind: 'version';
      readonly version: string;
      readonly allowDowngrade?: boolean;
      readonly allowPrerelease?: boolean;
      readonly manifestRange?: string;
    };

export interface ApmPlanPackageSelection {
  readonly selector: ApmPlanPackageSelector;
  readonly target: ApmPlanTargetSelection;
}

export interface ApmPlanPolicyInput {
  readonly dependencyUpdates?: ApmPlanDependencyUpdateMode;
  readonly maxGeneratorIterations?: number;
  /** Applies when `dependencyUpdates` is `maximal`. */
  readonly maximal?: Partial<ApmResolutionPolicy>;
  readonly repairInstallations?: boolean;
  readonly repairProjections?: boolean;
  readonly selections?: readonly ApmPlanPackageSelection[];
}

export interface ApmPlanPolicy {
  readonly dependencyUpdates: ApmPlanDependencyUpdateMode;
  readonly maxGeneratorIterations: number;
  readonly repairInstallations: boolean;
  readonly repairProjections: boolean;
  readonly selections: readonly ApmPlanPackageSelection[];
  readonly maximal?: ApmResolutionPolicy;
}

export type ApmPlanBlockerCode =
  | 'plan.artifact-identity-unknown'
  | 'plan.downgrade-not-allowed'
  | 'plan.executor-incompatible'
  | 'plan.generator-nonconvergent'
  | 'plan.generator-selection-conflict'
  | 'plan.host-upgrade-required'
  | 'plan.input-changed'
  | 'plan.maximal-expo-unknown'
  | 'plan.maximal-incomplete'
  | 'plan.maximal-unsatisfiable'
  | 'plan.maximal-unsupported-manager'
  | 'plan.native-impact-unknown'
  | 'plan.non-registry-selection-unsupported'
  | 'plan.peer-conflict'
  | 'plan.prerelease-not-allowed'
  | 'plan.protocol-unavailable'
  | 'plan.resolution-failed'
  | 'plan.selection-ambiguous'
  | 'plan.selection-conflict'
  | 'plan.selection-not-found'
  | 'plan.status-incomplete'
  | 'plan.step-cycle'
  | 'plan.target-invalid'
  | 'plan.target-unavailable';

export interface ApmPlanBlockerScope {
  readonly kind: 'host' | 'install-root' | 'migration' | 'package' | 'project' | 'projection';
  readonly id?: string;
  readonly path?: string;
}

export interface ApmPlanBlocker {
  readonly code: `protocol.${string}` | ApmPlanBlockerCode;
  readonly evidence: readonly string[];
  readonly reason: string;
  readonly scope: ApmPlanBlockerScope;
  readonly nextAction?: string;
}

export interface ApmPlanDependencyTarget {
  readonly direct: boolean;
  readonly installRootId: string;
  readonly name: string;
  readonly packageId: string;
  readonly reason: string;
  readonly source: 'compatible' | 'exact' | 'latest';
  readonly targetVersion: string;
  readonly currentRange?: string;
  readonly currentVersion?: string;
  readonly kind?: 'dependency' | 'development' | 'optional' | 'peer' | 'peer-optional';
  readonly ownerPath?: string;
  readonly targetRange?: string;
}

export interface ApmPlanTargetSelectionResult {
  readonly blockers: readonly ApmPlanBlocker[];
  readonly targets: readonly ApmPlanDependencyTarget[];
  /** Unchanged direct versions which a fresh maximal resolution must not move. */
  readonly held?: readonly ApmPlanDependencyTarget[];
}

export interface ApmPlanFileChange {
  readonly kind: 'create' | 'delete' | 'update';
  readonly path: string;
  readonly afterContent?: string;
  readonly afterDigest?: string;
  readonly beforeContent?: string;
  readonly beforeDigest?: string;
}

export interface ApmPlanArtifactIdentity {
  readonly id: string;
  readonly packageName: string;
  readonly source: 'file' | 'git' | 'registry' | 'workspace';
  readonly integrity?: string;
  readonly resolved?: string;
  readonly version?: string;
}

export interface ApmPlanResolvedPackage {
  readonly dependencies: readonly string[];
  readonly direct: boolean;
  readonly id: string;
  readonly name: string;
  readonly source: ApmPlanArtifactIdentity['source'];
  readonly integrity?: string;
  readonly peerContext?: string;
  readonly version?: string;
}

export interface ApmPlanResolutionRequest {
  readonly installRootId: string;
  readonly installRootPath: string;
  readonly manager: ApmPackageManagerName;
  readonly packagePaths: readonly string[];
  readonly rootPath: string;
  readonly targets: readonly ApmPlanDependencyTarget[];
  /** Resolve without the existing lockfile so it cannot cap transitive versions. */
  readonly freshResolution?: boolean;
  /** Direct versions pinned while resolving; they are not update targets. */
  readonly held?: readonly ApmPlanDependencyTarget[];
  readonly linker?: string;
  readonly lockfilePath?: string;
  readonly managerVersion?: string;
  /** Lock graph a fresh resolution replaces, used to refuse silent downgrades. */
  readonly previousPackages?: readonly ApmLockedPackageEvidence[];
}

export interface ApmPlanResolutionEffects {
  readonly cache: 'isolated' | 'manager-default';
  readonly lifecycleScripts: false;
  readonly network: 'allowed' | 'offline';
  readonly projectWrites: false;
}

export interface ApmPlanResolutionResult {
  readonly artifacts: readonly ApmPlanArtifactIdentity[];
  readonly blockers: readonly ApmPlanBlocker[];
  readonly complete: boolean;
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly effects: ApmPlanResolutionEffects;
  readonly files: readonly ApmPlanFileChange[];
  readonly installRootId: string;
  readonly installRootPath: string;
  readonly manager: ApmPackageManagerName;
  readonly packages: readonly ApmPlanResolvedPackage[];
  readonly linker?: string;
  readonly managerVersion?: string;
}

export interface ApmPlanResolutionPort {
  readonly resolveAsync: (input: ApmPlanResolutionRequest) => Promise<ApmPlanResolutionResult>;
}

export interface ApmPlanExecutorIdentity {
  readonly apmVersion: string;
  readonly runtime: 'browser' | 'node' | 'other';
  readonly runtimeVersion?: string;
}

export interface ApmPlanInput {
  readonly executor: ApmPlanExecutorIdentity;
  readonly status: ApmStatusResult;
  readonly policy?: ApmPlanPolicyInput;
}

export interface ApmPlanProjectInput {
  readonly rootPath: string;
  readonly availability?: ApmStatusAvailabilityMode;
  readonly policy?: ApmPlanPolicyInput;
}

export interface ApmPlanDigestPort {
  readonly digestAsync: (value: string) => Promise<string>;
}

export interface ApmPlanInputFingerprint {
  readonly availabilityCheckedAt: readonly string[];
  readonly statusSchemaVersion: number;
  readonly value: string;
}

export interface ApmPlanStep {
  readonly evidence: readonly string[];
  readonly execution: ApmPlanStepExecution;
  readonly id: string;
  readonly kind:
    | 'dependency-files'
    | 'follow-up'
    | 'host-restart'
    | 'install'
    | 'migration'
    | 'projection'
    | 'validation';
  readonly prerequisites: readonly string[];
  readonly reason: string;
  readonly installRootId?: string;
  readonly owner?: string;
}

export interface ApmPlanProtocolRequest {
  readonly inputFingerprint: ApmPlanInputFingerprint;
  readonly policy: ApmPlanPolicy;
  readonly resolutions: readonly ApmPlanResolutionResult[];
  readonly status: ApmStatusResult;
  readonly targets: readonly ApmPlanDependencyTarget[];
}

export interface ApmPlanProtocolResult {
  readonly artifacts: readonly ApmPlanArtifactIdentity[];
  readonly blockers: readonly ApmPlanBlocker[];
  readonly complete: boolean;
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly effects: readonly ApmReleaseEffect[];
  readonly files: readonly ApmPlanFileChange[];
  readonly findings: readonly ApmStatusFinding[];
  readonly requiredSelections: readonly ApmPlanPackageSelection[];
  readonly steps: readonly ApmPlanStep[];
}

export interface ApmPlanProtocolPort {
  readonly planProtocolAsync: (input: ApmPlanProtocolRequest) => Promise<ApmPlanProtocolResult>;
}

export interface ApmPlanProjectOptions {
  readonly protocol?: ApmPlanProtocolPort;
  readonly status?: ApmProjectStatusPort;
}

export interface ApmPlanMaximalSelectionPort {
  readonly selectAsync: (input: {
    readonly excluded: ReadonlySet<string>;
    readonly policy: ApmPlanPolicy;
    readonly status: ApmStatusResult;
  }) => Promise<ApmPlanTargetSelectionResult>;
}

export interface ApmPlanPorts {
  readonly digest: ApmPlanDigestPort;
  readonly resolution: ApmPlanResolutionPort;
  /** Required for the `maximal` dependency update mode. */
  readonly maximal?: ApmPlanMaximalSelectionPort;
  readonly protocol?: ApmPlanProtocolPort;
}

export interface ApmPlanResult {
  readonly artifacts: readonly ApmPlanArtifactIdentity[];
  readonly blockers: readonly ApmPlanBlocker[];
  readonly complete: boolean;
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly effects: readonly ApmReleaseEffect[];
  readonly executor: ApmPlanExecutorIdentity;
  readonly files: readonly ApmPlanFileChange[];
  readonly findings: readonly ApmStatusFinding[];
  readonly id: string;
  readonly inputFingerprint: ApmPlanInputFingerprint;
  readonly operation: 'plan';
  readonly packages: readonly ApmPlanResolvedPackage[];
  readonly policy: ApmPlanPolicy;
  readonly rootPath: string;
  readonly schemaVersion: 2;
  readonly steps: readonly ApmPlanStep[];
  readonly targets: readonly ApmPlanDependencyTarget[];
}
