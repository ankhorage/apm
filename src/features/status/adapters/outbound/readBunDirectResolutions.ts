import type { ApmLockedPackageEvidence } from '../../../../types/status.js';
import type { ApmManagerInspectionInput } from '../../../../types/status-inventory.js';
import { parseBunPackagePath } from '../../domain/parseBunPackagePath.js';
import { resolveBunPackageId } from '../../domain/resolveBunPackageId.js';
import { declarationPairs } from '../../utils/declarationPairs.js';
import { declarationResolutionKey } from '../../utils/declarationResolutionKey.js';

/*** Resolve direct Bun declarations from root/workspace placement without global version guessing. */
export function readBunDirectResolutions(
  input: ApmManagerInspectionInput,
  packages: readonly ApmLockedPackageEvidence[],
): ReadonlyMap<string, string> {
  const placements = Object.fromEntries(packages.map((pkg) => [pkg.id.slice(4), pkg]));
  return new Map(
    input.root.manifests.flatMap((manifest) => {
      const names =
        manifest.packageRoot === input.root.rootPath
          ? []
          : manifest.name === undefined
            ? undefined
            : parseBunPackagePath(manifest.name);
      if (names === undefined) return [];
      return declarationPairs(manifest).flatMap(([name]) => {
        const resolved = resolveBunPackageId(names, name, placements);
        return resolved === undefined
          ? []
          : [[declarationResolutionKey(manifest.manifestPath, name), resolved] as const];
      });
    }),
  );
}
