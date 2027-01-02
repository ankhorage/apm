import type { ApmReleasePackage } from './release-order.js';
import type { ApmUpdateEdit, ApmUpdateSelector } from './update-repository.js';

export interface ApmCoordinateUpdatesInput {
  /** Selected GitHub "owner/name" identities from the shared APM configuration. */
  readonly repositories: readonly string[];
  readonly selector: ApmUpdateSelector;
}

/** Evidence of one repository's current default branch. */
export interface ApmCoordinatedRepository {
  /** Declarations the canonical update policy would move now. */
  readonly edits: readonly ApmUpdateEdit[];
  readonly packages: readonly ApmReleasePackage[];
  /** Publishable packages those edits require to be released. */
  readonly releases: readonly string[];
  readonly repository: string;
  readonly revision: string;
  /** Publishable packages whose release from the default branch is not yet published. */
  readonly unreleased: readonly string[];
  /** Present when a fresh maximal resolution would change the lockfile. */
  readonly lockfileDigest?: string;
}

/** The single grouped dependency pull request of one repository. */
export interface ApmCandidatePull {
  readonly headSha: string;
  readonly number: number;
  readonly repository: string;
}

export interface ApmPullCheck {
  readonly id: number;
  readonly name: string;
  readonly status: string;
  readonly app?: string;
  readonly conclusion?: string;
}

export interface ApmPullState {
  readonly changesRequested: boolean;
  readonly checks: readonly ApmPullCheck[];
  readonly draft: boolean;
  readonly headSha: string;
  readonly merged: boolean;
  readonly open: boolean;
  readonly sameRepository: boolean;
  /** Commit statuses, newest first. */
  readonly statuses: readonly { readonly context: string; readonly state: string }[];
  readonly unresolvedThreads: boolean;
  /** Undefined while GitHub is still computing mergeability. */
  readonly mergeable?: boolean;
}

export type ApmMergeDecision =
  { readonly action: 'block'; readonly reason: string } | { readonly action: 'merge' | 'wait' };

export interface ApmCoordinationBlocker {
  readonly reason: string;
  readonly repository: string;
}

export interface ApmCoordinationRound {
  readonly blocked: readonly ApmCoordinationBlocker[];
  /** Independent repositories which can proceed now, in parallel. */
  readonly ready: readonly ApmCoordinatedRepository[];
}

export interface ApmCoordinateUpdatesResult {
  readonly blocked: readonly ApmCoordinationBlocker[];
  /** One entry per completed repository update or verified release. */
  readonly completed: readonly {
    readonly releases: readonly string[];
    readonly repository: string;
    readonly pullRequest?: number;
  }[];
}

export interface ApmCoordinateUpdatesPorts {
  /** Squash-merge exactly the validated head. */
  readonly mergePullAsync: (pull: ApmCandidatePull) => Promise<void>;
  /** Create, reuse or refresh the repository's candidate pull request. */
  readonly publishCandidateAsync: (
    repository: ApmCoordinatedRepository,
    selector: ApmUpdateSelector,
    propagated: readonly string[],
  ) => Promise<ApmCandidatePull>;
  readonly readPublishedVersionsAsync: (
    packageNames: readonly string[],
  ) => Promise<Readonly<Record<string, string>>>;
  readonly readPullAsync: (pull: ApmCandidatePull) => Promise<ApmPullState>;
  readonly readRepositoryAsync: (
    repository: string,
    selector: ApmUpdateSelector,
    propagated: readonly string[],
  ) => Promise<ApmCoordinatedRepository>;
  /** Pause between two observations of CI or release progress. */
  readonly waitAsync: () => Promise<void>;
}
