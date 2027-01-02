import { lt, minVersion, satisfies, validRange } from 'semver';

import type { ApmPlanDependencyTarget } from '../../../types/plan.js';
import type { ApmUpdateManifest } from '../../../types/update-repository.js';
import { parseDependencyDeclaration } from '../../update/domain/parseDependencyDeclaration.js';

/***
 * Name declarations which post-install owner commands moved against the reviewed resolution.
 *
 * A reviewed target must still be admitted, and no existing declaration may be lowered or removed.
 */
export function findDeclarationViolations(
  before: readonly ApmUpdateManifest[],
  after: readonly ApmUpdateManifest[],
  targets: readonly ApmPlanDependencyTarget[],
): readonly string[] {
  return before.flatMap(({ manifestPath, declarations }) => {
    const current = after.find((manifest) => manifest.manifestPath === manifestPath);
    return declarations.flatMap((declaration) => {
      const next = current?.declarations.find(
        ({ kind, name }) => kind === declaration.kind && name === declaration.name,
      );
      const label = `${manifestPath}: ${declaration.name}`;
      if (next === undefined) return [`${label} was removed`];
      const range = parseDependencyDeclaration(next).versionRange;
      const previous = parseDependencyDeclaration(declaration).versionRange;
      if (validRange(range) === null || validRange(previous) === null) {
        return range === previous ? [] : [`${label} changed from ${previous} to ${range}`];
      }
      const floor = minVersion(previous);
      const nextFloor = minVersion(range);
      const isLowered = floor !== null && nextFloor !== null && lt(nextFloor, floor);
      const target = targets.find(
        (item) => item.ownerPath === manifestPath && item.name === declaration.name,
      );
      const isRejected = target !== undefined && !satisfies(target.targetVersion, range);
      return isLowered || isRejected ? [`${label} changed from ${previous} to ${range}`] : [];
    });
  });
}
