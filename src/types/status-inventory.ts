import type {
  ApmInstalledPackageEvidence,
  ApmLockedPackageEvidence,
  ApmLockfileEvidence,
  ApmPackageManagerEvidence,
  ApmStatusDiagnostic,
} from './status.js';

export interface ApmParsedPackageManifest {
  readonly dependencies: Readonly<Record<string, string>>;
  readonly devDependencies: Readonly<Record<string, string>>;
  readonly manifestPath: string;
  readonly optionalDependencies: Readonly<Record<string, string>>;
  readonly optionalPeers: ReadonlySet<string>;
  readonly packageRoot: string;
  readonly peerDependencies: Readonly<Record<string, string>>;
  readonly name?: string;
  readonly packageManager?: string;
}

export interface ApmDiscoveredInstallRoot {
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly id: string;
  readonly lockfileCandidates: readonly ApmLockfileCandidate[];
  readonly manager: ApmPackageManagerEvidence;
  readonly manifests: readonly ApmParsedPackageManifest[];
  readonly rootPath: string;
}

export interface ApmLockfileCandidate {
  readonly fileName: string;
  readonly manager: 'bun' | 'npm' | 'pnpm' | 'yarn';
  readonly path: string;
}

export interface ApmManagerLockEvidence {
  readonly complete: boolean;
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly directResolutions: ReadonlyMap<string, string>;
  readonly lockedPackages: readonly ApmLockedPackageEvidence[];
  readonly lockfile: ApmLockfileEvidence;
}

export interface ApmManagerInstallationEvidence {
  readonly complete: boolean;
  readonly diagnostics: readonly ApmStatusDiagnostic[];
  readonly installedPackages: readonly ApmInstalledPackageEvidence[];
  readonly linker: string;
}

export interface ApmManagerInspectionResult extends ApmManagerLockEvidence {
  readonly installedPackages: readonly ApmInstalledPackageEvidence[];
  readonly linker?: string;
}

export interface ApmManagerInspectionInput {
  readonly root: ApmDiscoveredInstallRoot;
}
