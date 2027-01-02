import type { ApmDependencyKind } from './status.js';

export interface ApmResolutionPeer {
  readonly optional: boolean;
  readonly range: string;
}

export interface ApmResolutionVersion {
  readonly peers: Readonly<Record<string, ApmResolutionPeer>>;
  readonly version: string;
  readonly deprecated?: boolean;
  readonly nodeEngine?: string;
}

export interface ApmRegistryPackageVersions {
  readonly versions: readonly ApmResolutionVersion[];
  readonly latestVersion?: string;
}

export interface ApmResolutionDeclaration {
  readonly kind: ApmDependencyKind;
  readonly manifestPath: string;
  /** Declaration key, which differs from the registry package name for npm aliases. */
  readonly name: string;
  readonly packageName: string;
  readonly range: string;
  readonly versionRange: string;
  /** Version the lockfile currently selects; a floor that prevents downgrades, never a ceiling. */
  readonly lockedVersion?: string;
}

export interface ApmResolutionPolicy {
  /** Require every existing `@ankhorage/*` dependency to use its latest published stable release. */
  readonly latestAnkhorage: boolean;
  /** GitHub "owner/name" identity for repository-specific ownership rules. */
  readonly repository?: string;
}

export interface ApmResolutionEnvironment {
  /** Data-only Expo SDK compatibility ranges of the installed, trusted `expo` package. */
  readonly expoRanges?: Readonly<Record<string, string>>;
  /** Omitted where the package manager does not enforce engines. */
  readonly nodeVersion?: string;
}

export interface ApmResolutionVariable {
  /** Declarations receive `version`; a fixed variable only constrains the others. */
  readonly fixed: boolean;
  readonly name: string;
  readonly versions: readonly ApmResolutionVersion[];
  readonly current?: ApmResolutionVersion;
  /** Present when workspaces must keep one package on separate compatibility lines. */
  readonly line?: string;
  /** Manifests whose declarations this variable decides. */
  readonly manifestPaths?: readonly string[];
}

export interface ApmResolutionConflict {
  readonly code: 'incomplete-search' | 'missing-evidence' | 'unsatisfiable';
  readonly evidence: readonly string[];
  readonly name: string;
  readonly reason: string;
}

export interface ApmJointResolution {
  readonly conflicts: readonly ApmResolutionConflict[];
  /** Jointly selected version per manifest and package; empty when conflicts exist. */
  readonly versions: ReadonlyMap<string, string>;
}

export interface ApmPackageVersionsPort {
  readonly readVersionsAsync: (packageName: string) => Promise<ApmRegistryPackageVersions>;
}
