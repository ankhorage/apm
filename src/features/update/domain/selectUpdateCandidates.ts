import { validRange } from 'semver';

import type {
  ApmUpdateCandidate,
  ApmUpdateManifest,
  ApmUpdateSelector,
} from '../../../types/update-repository.js';

import { parseDependencyDeclaration } from './parseDependencyDeclaration.js';
import { resolveAllowedVersions } from './resolveAllowedVersions.js';

/*** Select existing direct registry declarations matched by the selector and allowed by policy. */
export function selectUpdateCandidates(
  repository: string,
  manifests: readonly ApmUpdateManifest[],
  selector: ApmUpdateSelector,
  propagated: readonly string[] = [],
): readonly ApmUpdateCandidate[] {
  const workspaceNames = new Set(manifests.map((manifest) => manifest.name));
  return manifests.flatMap(({ declarations, manifestPath }) =>
    declarations.flatMap((declaration) => {
      const { packageName, versionRange } = parseDependencyDeclaration(declaration);
      if (workspaceNames.has(packageName) || validRange(versionRange) === null) return [];
      const isSelected =
        propagated.includes(packageName) ||
        matchesSelector(selector, declaration.name, packageName);
      if (!isSelected) return [];
      const allowed = resolveAllowedVersions(repository, packageName, versionRange);
      return allowed === undefined
        ? []
        : [{ ...declaration, manifestPath, packageName, versionRange, allowed }];
    }),
  );
}

/*** Decide whether one declaration belongs to the requested update. */
function matchesSelector(selector: ApmUpdateSelector, name: string, packageName: string): boolean {
  if (selector.kind === 'package') {
    return selector.name === name || selector.name === packageName;
  }
  return packageName.startsWith('@ankhorage/') === (selector.kind === 'ankhorage');
}
