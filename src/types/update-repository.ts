import type { ApmDependencyKind } from './status.js';

export type ApmUpdateSelector =
  | { readonly kind: 'ankhorage' }
  | { readonly kind: 'external' }
  | { readonly kind: 'package'; readonly name: string };

export interface ApmUpdateRepositoryInput {
  /** GitHub "owner/name" identity used by the canonical repository-specific ownership rules. */
  readonly repository: string;
  /** Root of a clean, disposable checkout which receives the candidate. */
  readonly rootPath: string;
  readonly selector: ApmUpdateSelector;
  /** Internal packages released earlier in the same run, updated together with the selection. */
  readonly propagated?: readonly string[];
}

export interface ApmUpdateManifest {
  readonly declarations: readonly ApmUpdateDeclaration[];
  /** Never published: declared private, or outside the root package and its workspaces. */
  readonly isPrivate: boolean;
  readonly manifestPath: string;
  readonly name?: string;
  readonly version?: string;
}

export interface ApmUpdateDeclaration {
  readonly kind: ApmDependencyKind;
  readonly name: string;
  readonly range: string;
}

export interface ApmUpdateCandidate extends ApmUpdateDeclaration {
  /** Semver range of the versions the canonical policy allows. */
  readonly allowed: string;
  readonly manifestPath: string;
  /** Registry package name, which differs from the declaration name for npm aliases. */
  readonly packageName: string;
  readonly versionRange: string;
}

export interface ApmUpdateEdit extends ApmUpdateDeclaration {
  readonly manifestPath: string;
  readonly targetRange: string;
}

export interface ApmUpdateRepositoryResult {
  /** Project-relative files changed by the candidate; empty means there is nothing to propose. */
  readonly changedFiles: readonly string[];
  readonly edits: readonly ApmUpdateEdit[];
  /** Updates which only another canonical owner path can perform. */
  readonly ownerBoundaries: readonly string[];
  /** Publishable packages named by the created patch Changeset. */
  readonly releasedPackages: readonly string[];
}

export interface ApmUpdateRepositoryPorts {
  readonly createChangesetAsync: (
    packageNames: readonly string[],
    summary: string,
  ) => Promise<void>;
  readonly listChangedFilesAsync: () => Promise<readonly string[]>;
  readonly readManifestsAsync: () => Promise<readonly ApmUpdateManifest[]>;
  /** Jointly compatible stable version per candidate, shared with maximal project planning. */
  readonly resolveTargetsAsync: (
    candidates: readonly ApmUpdateCandidate[],
    manifests: readonly ApmUpdateManifest[],
  ) => Promise<readonly (string | undefined)[]>;
  readonly synchronizeAsync: (input: { readonly toolchainChanged: boolean }) => Promise<void>;
  readonly updateLockfileAsync: (names: readonly string[]) => Promise<void>;
  readonly writeEditsAsync: (edits: readonly ApmUpdateEdit[]) => Promise<void>;
}
