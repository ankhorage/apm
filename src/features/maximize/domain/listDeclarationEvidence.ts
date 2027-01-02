import type { ApmPackageDeclarationEvidence } from '../../../types/maximize.js';
import type { ApmStatusResult } from '../../../types/status.js';

/*** Join every direct declaration with its locked and installed versions. */
export function listDeclarationEvidence(
  status: ApmStatusResult,
): readonly ApmPackageDeclarationEvidence[] {
  return status.installRoots.flatMap((root) =>
    root.declarations.map((declaration) => {
      const { resolvedPackageId } = declaration;
      const locked = root.lockedPackages.find(({ id }) => id === resolvedPackageId);
      const installed = root.installedPackages.find(
        ({ packageId, state }) => packageId === resolvedPackageId && state === 'present',
      );
      return {
        installRootId: root.id,
        name: declaration.name,
        kind: declaration.kind,
        ownerPath: declaration.ownerPath,
        declaredRange: declaration.range,
        ...(locked?.version === undefined ? {} : { lockedVersion: locked.version }),
        ...(installed?.version === undefined ? {} : { installedVersion: installed.version }),
      };
    }),
  );
}
