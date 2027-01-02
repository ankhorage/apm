import type { ApmApplyPermissions, ApmApplyResult } from './apply.js';
import type { ApmPlanResult } from './plan.js';
import type { ApmDependencyKind } from './status.js';
import type { ApmVerifyResult } from './verify.js';

export type ApmPackageHealthState = 'available' | 'blocked' | 'current' | 'failed' | 'unknown';

export type ApmPackageUpdateLevel = 'major' | 'minor' | 'patch';

/** Evidence for one direct `dependencies` or `devDependencies` declaration. */
export interface ApmPackageHealth {
  readonly declaredRange: string;
  readonly evidence: readonly string[];
  readonly installRootId: string;
  readonly kind: 'dependency' | 'development';
  readonly name: string;
  /** Project-relative owning manifest. */
  readonly ownerPath: string;
  readonly state: ApmPackageHealthState;
  /** Version read from the installed package, independent of the lockfile. */
  readonly installedVersion?: string;
  readonly lockedVersion?: string;
  readonly reason?: string;
  /** Jointly feasible target, or the attempted target of a recorded failure. */
  readonly targetVersion?: string;
  readonly update?: ApmPackageUpdateLevel;
}

/** A target recorded by an earlier apply operation which did not succeed. */
export interface ApmFailedTarget {
  readonly installRootId: string;
  readonly name: string;
  readonly reason: string;
  readonly targetVersion: string;
}

export interface ApmReconcileResult {
  readonly evidence: readonly string[];
  readonly state: 'completed' | 'failed' | 'skipped';
}

export interface ApmMaximizeInput {
  /** `plan` is read-only; `apply` installs and verifies the jointly resolved graph. */
  readonly mode: 'apply' | 'plan';
  readonly rootPath: string;
  /** Require the latest published stable release of every `@ankhorage/*` dependency. */
  readonly latestAnkhorage?: boolean;
  readonly permissions?: ApmApplyPermissions;
  readonly repository?: string;
}

export interface ApmMaximizeBlocker {
  readonly code: string;
  readonly evidence: readonly string[];
  readonly reason: string;
}

export interface ApmMaximizeResult {
  readonly blockers: readonly ApmMaximizeBlocker[];
  readonly operation: 'maximize';
  readonly packages: readonly ApmPackageHealth[];
  readonly plan: ApmPlanResult;
  readonly rootPath: string;
  readonly schemaVersion: 1;
  readonly status: 'blocked' | 'current' | 'failed' | 'planned' | 'updated';
  readonly apply?: ApmApplyResult;
  readonly reconcile?: ApmReconcileResult;
  readonly verify?: ApmVerifyResult;
}

export interface ApmMaximizePorts {
  readonly applyAsync: (
    plan: ApmPlanResult,
    permissions: ApmApplyPermissions,
  ) => Promise<ApmApplyResult>;
  /** Name the post-install owner commands this project requires. */
  readonly listReconcilersAsync: (rootPath: string) => Promise<readonly string[]>;
  readonly planAsync: (input: ApmMaximizeInput) => Promise<{
    readonly declarations: readonly ApmPackageDeclarationEvidence[];
    readonly plan: ApmPlanResult;
  }>;
  readonly readFailedTargetsAsync: (rootPath: string) => Promise<readonly ApmFailedTarget[]>;
  /** Run the installed Devtools sync and Expo fix without letting them undo the reviewed targets. */
  readonly reconcileAsync: (plan: ApmPlanResult) => Promise<ApmReconcileResult>;
  /** Persist a failure the apply journal does not cover. */
  readonly recordFailureAsync: (input: {
    readonly operationId: string;
    readonly reason: string;
    readonly rootPath: string;
  }) => Promise<void>;
  readonly verifyAsync: (rootPath: string, operationId: string) => Promise<ApmVerifyResult>;
}

export interface ApmPackageDeclarationEvidence {
  readonly declaredRange: string;
  readonly installRootId: string;
  readonly kind: ApmDependencyKind;
  readonly name: string;
  readonly ownerPath: string;
  readonly installedVersion?: string;
  readonly lockedVersion?: string;
}
