import { validRange } from 'semver';

import type {
  ApmPackageVersionsPort,
  ApmResolutionDeclaration,
} from '../../../../types/resolution.js';
import type { ApmUpdateCandidate, ApmUpdateManifest } from '../../../../types/update-repository.js';
import { readExpoRangesAsync } from '../../../resolution/adapters/outbound/readExpoRangesAsync.js';
import { resolveJointDependenciesAsync } from '../../../resolution/application/resolveJointDependenciesAsync.js';
import { selectionKey } from '../../../resolution/domain/selectionKey.js';
import { parseDependencyDeclaration } from '../../domain/parseDependencyDeclaration.js';

export interface ResolveUpdateTargetsInput {
  readonly candidates: readonly ApmUpdateCandidate[];
  readonly manifests: readonly ApmUpdateManifest[];
  readonly repository: string;
  readonly rootPath: string;
  readonly versions: ApmPackageVersionsPort;
}

/***
 * Resolve all update candidates of one repository with the shared joint resolution.
 *
 * Unselected declarations stay where they are and constrain the candidates. Peer violations the
 * repository already has never block an update. Missing candidate evidence, or a mandatory release
 * which a package APM may not move rejects, fails the operation.
 */
export async function resolveUpdateTargetsAsync({
  candidates,
  manifests,
  repository,
  rootPath,
  versions,
}: ResolveUpdateTargetsInput): Promise<readonly (string | undefined)[]> {
  const workspaceNames = new Set(manifests.map((manifest) => manifest.name));
  const selected = new Set(candidates.map(({ packageName }) => packageName));
  const declarations = manifests.flatMap(({ manifestPath, declarations: declared }) =>
    declared.flatMap((declaration): readonly ApmResolutionDeclaration[] => {
      const parsed = parseDependencyDeclaration(declaration);
      if (workspaceNames.has(parsed.packageName) || validRange(parsed.versionRange) === null) {
        return [];
      }
      return [{ ...declaration, ...parsed, manifestPath }];
    }),
  );
  const expoRanges = declarations.some(({ packageName }) => packageName === 'expo')
    ? await readExpoRangesAsync(rootPath)
    : undefined;
  const resolved = await resolveJointDependenciesAsync(
    {
      declarations,
      // Bun does not enforce engines, so the updater does not newly restrict by them.
      environment: expoRanges === undefined ? {} : { expoRanges },
      holdUnmovable: true,
      tolerateExisting: true,
      policy: { latestAnkhorage: true, repository },
      pinned: new Set(
        declarations
          .map(({ packageName }) => packageName)
          .filter((packageName) => !selected.has(packageName)),
      ),
    },
    versions,
  );
  if (resolved.conflicts.length > 0) {
    throw new Error(
      resolved.conflicts
        .map(({ name, reason, evidence }) => `${name}: ${reason} ${evidence.join('; ')}`)
        .join('\n'),
    );
  }
  return candidates.map((candidate) => resolved.versions.get(selectionKey(candidate)));
}
