import { validRange } from 'semver';

import type { ApmPlanDependencyTarget } from '../../../types/plan.js';
import type { ApmResolutionDeclaration } from '../../../types/resolution.js';
import type { ApmInstallRootInventory, ApmStatusResult } from '../../../types/status.js';
import { parseDependencyDeclaration } from '../../update/domain/parseDependencyDeclaration.js';
import { rewriteDeclaredRange } from '../../update/domain/rewriteDeclaredRange.js';

export interface MaximalDeclaration extends ApmResolutionDeclaration {
  readonly packageId: string;
}

/***
 * Describe the direct registry declarations of one install root.
 *
 * Workspace, file, git and tag declarations have no registry version to move and are left out.
 */
export function listMaximalDeclarations(
  status: ApmStatusResult,
  root: ApmInstallRootInventory,
): readonly MaximalDeclaration[] {
  return root.declarations.flatMap((declaration): readonly MaximalDeclaration[] => {
    const { packageName, versionRange } = parseDependencyDeclaration(declaration);
    if (validRange(versionRange) === null || versionRange.trim() === '') return [];
    const locked = root.lockedPackages.find(({ id }) => id === declaration.resolvedPackageId);
    if (locked !== undefined && locked.source !== 'registry') return [];
    const dependency = status.dependencies.find(
      (item) =>
        item.installRootId === root.id &&
        item.declaration?.resolvedPackageId === declaration.resolvedPackageId &&
        item.name === locked?.name,
    );
    return [
      {
        kind: declaration.kind,
        manifestPath: declaration.ownerPath,
        name: declaration.name,
        packageName,
        range: declaration.range,
        versionRange,
        packageId:
          dependency?.packageId ?? `decl:${root.id}:${declaration.ownerPath}:${declaration.name}`,
        ...(locked?.version === undefined ? {} : { lockedVersion: locked.version }),
      },
    ];
  });
}

/*** Emit one target for every declaration whose range or locked version has to move. */
export function buildMaximalTargets(
  installRootId: string,
  declarations: readonly MaximalDeclaration[],
  versions: ReadonlyMap<string, string>,
): readonly ApmPlanDependencyTarget[] {
  return declarations.flatMap((declaration): readonly ApmPlanDependencyTarget[] => {
    const targetVersion = versions.get(declaration.packageName);
    if (targetVersion === undefined) return [];
    const targetRange = rewriteDeclaredRange({ ...declaration, allowed: '*' }, targetVersion);
    const { lockedVersion, range } = declaration;
    const isPeer = declaration.kind === 'peer' || declaration.kind === 'peer-optional';
    const isCurrent =
      targetRange === range &&
      (isPeer || lockedVersion === undefined || lockedVersion === targetVersion);
    if (isCurrent) return [];
    return [
      {
        installRootId,
        packageId: declaration.packageId,
        ownerPath: declaration.manifestPath,
        name: declaration.name,
        direct: true,
        kind: declaration.kind,
        currentRange: range,
        ...(lockedVersion === undefined ? {} : { currentVersion: lockedVersion }),
        targetVersion,
        targetRange,
        source: 'latest',
        reason: 'Newest jointly compatible version permitted by the maximal update policy.',
      },
    ];
  });
}
