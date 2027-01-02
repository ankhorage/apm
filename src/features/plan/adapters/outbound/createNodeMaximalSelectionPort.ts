import path from 'node:path';

import type {
  ApmPlanBlocker,
  ApmPlanDependencyTarget,
  ApmPlanMaximalSelectionPort,
  ApmPlanTargetSelectionResult,
} from '../../../../types/plan.js';
import type {
  ApmPackageVersionsPort,
  ApmResolutionConflict,
} from '../../../../types/resolution.js';
import type { ApmInstallRootInventory, ApmStatusResult } from '../../../../types/status.js';
import { readExpoRangesAsync } from '../../../resolution/adapters/outbound/readExpoRangesAsync.js';
import { resolveJointDependenciesAsync } from '../../../resolution/application/resolveJointDependenciesAsync.js';
import { buildMaximalTargets, listMaximalDeclarations } from '../../domain/buildMaximalTargets.js';

/*** Select jointly compatible maximal targets per install root from registry and Expo evidence. */
export function createNodeMaximalSelectionPort(
  versions: ApmPackageVersionsPort,
): ApmPlanMaximalSelectionPort {
  return {
    selectAsync: async ({ status, policy, excluded }) => {
      const results = await Promise.all(
        status.installRoots.map((root) =>
          selectRootAsync(status, root, policy, excluded, versions),
        ),
      );
      return {
        targets: results.flatMap(({ targets }) => targets),
        blockers: results.flatMap(({ blockers }) => blockers),
      };
    },
  };
}

/*** Resolve one install root, which owns exactly one lock graph. */
async function selectRootAsync(
  status: ApmStatusResult,
  root: ApmInstallRootInventory,
  policy: Parameters<ApmPlanMaximalSelectionPort['selectAsync']>[0]['policy'],
  excluded: ReadonlySet<string>,
  versions: ApmPackageVersionsPort,
): Promise<ApmPlanTargetSelectionResult> {
  const declarations = listMaximalDeclarations(status, root);
  if (declarations.length === 0) return { targets: [], blockers: [] };
  const manager = root.manager.name;
  if (manager !== 'bun' && manager !== 'npm') {
    return blocked(root, {
      code: 'plan.maximal-unsupported-manager',
      evidence: [manager ?? 'unknown'],
      reason: 'Maximal resolution can verify peer constraints only for Bun and npm install roots.',
    });
  }
  const usesExpo = declarations.some(({ packageName }) => packageName === 'expo');
  const expoRanges = usesExpo
    ? await readExpoRangesAsync(path.resolve(status.rootPath, root.rootPath))
    : undefined;
  if (usesExpo && expoRanges === undefined) {
    return blocked(root, {
      code: 'plan.maximal-expo-unknown',
      evidence: ['node_modules/expo/bundledNativeModules.json'],
      reason: 'The installed Expo SDK compatibility constraints are unavailable.',
      nextAction: 'Install the project dependencies before planning maximal updates.',
    });
  }
  const resolved = await resolveJointDependenciesAsync(
    {
      declarations,
      environment: {
        nodeVersion: process.versions.node,
        ...(expoRanges === undefined ? {} : { expoRanges }),
      },
      policy: policy.maximal ?? { latestAnkhorage: true },
      excluded,
    },
    versions,
  );
  const targets: readonly ApmPlanDependencyTarget[] = buildMaximalTargets(
    root.id,
    declarations,
    resolved.versions,
  );
  return { targets, blockers: resolved.conflicts.map((conflict) => toBlocker(root, conflict)) };
}

/*** Translate one resolution conflict into plan evidence. */
function toBlocker(
  root: ApmInstallRootInventory,
  { code, name, evidence, reason }: ApmResolutionConflict,
): ApmPlanBlocker {
  return {
    code: code === 'unsatisfiable' ? 'plan.maximal-unsatisfiable' : 'plan.maximal-incomplete',
    scope: { kind: 'package', id: name, path: root.rootPath },
    evidence,
    reason,
  };
}

/*** Block one install root without proposing partial targets. */
function blocked(
  root: ApmInstallRootInventory,
  blocker: Omit<ApmPlanBlocker, 'scope'>,
): ApmPlanTargetSelectionResult {
  return {
    targets: [],
    blockers: [{ ...blocker, scope: { kind: 'install-root', id: root.id, path: root.rootPath } }],
  };
}
