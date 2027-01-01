import type { ApmUpdateManifest } from './update-repository.js';

export interface ApmReleasePackage extends ApmUpdateManifest {
  /** GitHub "owner/name" identity; all packages of one repository share one candidate. */
  readonly repository: string;
}

export interface ApmReleaseOrderInput {
  readonly packages: readonly ApmReleasePackage[];
  /** Latest verified published version by registry package name. */
  readonly publishedVersions: Readonly<Record<string, string>>;
  /** Repositories which already need a candidate or release, with the packages they publish. */
  readonly changes?: readonly ApmReleaseChange[];
  /** Released package names which started this run; omit to evaluate every stale declaration. */
  readonly upstream?: readonly string[];
}

export interface ApmReleaseChange {
  readonly releases: readonly string[];
  readonly repository: string;
}

export interface ApmReleaseStep {
  /** Every internal package this repository updates in its single candidate. */
  readonly dependencies: readonly string[];
  /** Packages which need one patch release after that candidate. */
  readonly releases: readonly string[];
  readonly repository: string;
  /** Repositories whose releases must be published before this repository is ready. */
  readonly waitsFor: readonly string[];
}

export interface ApmReleaseBlocker {
  readonly evidence: readonly string[];
  readonly reason: 'cycle' | 'unavailable-version' | 'upstream-blocked';
  readonly repository: string;
}

export interface ApmReleaseOrder {
  readonly blocked: readonly ApmReleaseBlocker[];
  /** Steps of one wave are independent and may proceed in parallel. */
  readonly waves: readonly (readonly ApmReleaseStep[])[];
}
