import { validRange } from 'semver';

import type {
  ApmUpdateCandidate,
  ApmUpdateDeclaration,
  ApmUpdateManifest,
  ApmUpdateSelector,
} from '../../../types/update-repository.js';

import { resolveAllowedVersions } from './resolveAllowedVersions.js';

const ALIAS = /^npm:((?:@[^/@]+\/)?[^@]+)@(.+)$/u;

/*** Select existing direct registry declarations matched by the selector and allowed by policy. */
export function selectUpdateCandidates(
  repository: string,
  manifests: readonly ApmUpdateManifest[],
  selector: ApmUpdateSelector,
): readonly ApmUpdateCandidate[] {
  const workspaceNames = new Set(manifests.map((manifest) => manifest.name));
  return manifests.flatMap(({ declarations, manifestPath }) =>
    declarations.flatMap((declaration) => {
      const { packageName, versionRange } = parseDeclaration(declaration);
      if (workspaceNames.has(packageName) || validRange(versionRange) === null) return [];
      if (!matchesSelector(selector, declaration.name, packageName)) return [];
      const allowed = resolveAllowedVersions(repository, packageName, versionRange);
      return allowed === undefined
        ? []
        : [{ ...declaration, manifestPath, packageName, versionRange, allowed }];
    }),
  );
}

/*** Separate an npm alias into its registry package and version range. */
function parseDeclaration({ name, range }: ApmUpdateDeclaration): {
  readonly packageName: string;
  readonly versionRange: string;
} {
  const [, packageName, versionRange] = ALIAS.exec(range) ?? [];
  return packageName === undefined || versionRange === undefined
    ? { packageName: name, versionRange: range }
    : { packageName, versionRange };
}

/*** Decide whether one declaration belongs to the requested update. */
function matchesSelector(selector: ApmUpdateSelector, name: string, packageName: string): boolean {
  if (selector.kind === 'package') {
    return selector.name === name || selector.name === packageName;
  }
  return packageName.startsWith('@ankhorage/') === (selector.kind === 'ankhorage');
}
