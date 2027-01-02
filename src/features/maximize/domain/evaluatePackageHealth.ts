import { diff, gt, valid } from 'semver';

import type {
  ApmFailedTarget,
  ApmPackageDeclarationEvidence,
  ApmPackageHealth,
  ApmPackageUpdateLevel,
} from '../../../types/maximize.js';
import type { ApmPlanResult } from '../../../types/plan.js';

/***
 * Classify every direct runtime and development declaration from one maximal plan.
 *
 * `available` means jointly feasible, `failed` requires a recorded attempt, and incomplete evidence
 * is never reported as current.
 */
export function evaluatePackageHealth(
  declarations: readonly ApmPackageDeclarationEvidence[],
  plan: ApmPlanResult,
  failures: readonly ApmFailedTarget[],
): readonly ApmPackageHealth[] {
  return declarations.flatMap((declaration): readonly ApmPackageHealth[] => {
    const { kind } = declaration;
    if (kind !== 'dependency' && kind !== 'development') return [];
    return [evaluateDeclaration({ ...declaration, kind }, plan, failures)];
  });
}

/*** Apply failure, blocker, availability and currency evidence in that order. */
function evaluateDeclaration(
  declaration: ApmPackageDeclarationEvidence & Pick<ApmPackageHealth, 'kind'>,
  plan: ApmPlanResult,
  failures: readonly ApmFailedTarget[],
): ApmPackageHealth {
  const { name, installRootId, ownerPath, installedVersion, lockedVersion } = declaration;
  const base = { ...declaration, evidence: [] as readonly string[] };
  const target = plan.targets.find(
    (item) =>
      item.installRootId === installRootId &&
      item.name === name &&
      item.ownerPath === ownerPath &&
      item.kind === declaration.kind,
  );
  const from = installedVersion ?? lockedVersion;
  const failure = failures.find(
    (item) =>
      item.installRootId === installRootId &&
      item.name === name &&
      !isSurpassed(item.targetVersion, from),
  );
  if (failure !== undefined) {
    return {
      ...base,
      state: 'failed',
      reason: failure.reason,
      ...versionStep(from, failure.targetVersion),
    };
  }
  if (!plan.complete) return { ...base, ...describeBlocked(name, plan) };
  if (installedVersion === undefined) {
    return { ...base, state: 'unknown', reason: 'The installed version is unknown or absent.' };
  }
  if (target !== undefined && isNewer(target.targetVersion, installedVersion)) {
    return { ...base, state: 'available', ...versionStep(installedVersion, target.targetVersion) };
  }
  if (lockedVersion !== undefined && installedVersion !== lockedVersion) {
    return { ...base, state: 'unknown', reason: 'The installation does not match the lockfile.' };
  }
  return { ...base, state: 'current' };
}

/*** Separate packages named by a blocker from those merely left without a solution. */
function describeBlocked(
  name: string,
  { blockers }: ApmPlanResult,
): Pick<ApmPackageHealth, 'evidence' | 'reason' | 'state'> {
  const own = blockers.filter(({ scope }) => scope.id === name);
  return own.length > 0
    ? {
        state: 'blocked',
        reason: own.map(({ reason }) => reason).join(' '),
        evidence: own.flatMap(({ evidence }) => evidence),
      }
    : {
        state: 'unknown',
        reason: 'The joint resolution of this project is incomplete.',
        evidence: blockers.map(({ code }) => code),
      };
}

/*** A failure stops mattering once the project runs something newer than the attempted target. */
function isSurpassed(target: string, current: string | undefined): boolean {
  return current !== undefined && valid(current) !== null && gt(current, target);
}

/*** Compare versions only when both are exact. */
function isNewer(target: string, current: string | undefined): boolean {
  return current === undefined || (valid(current) !== null && gt(target, current));
}

/*** Describe the distance to a target. */
function versionStep(
  from: string | undefined,
  targetVersion: string,
): { readonly targetVersion: string; readonly update?: ApmPackageUpdateLevel } {
  const release = from === undefined || valid(from) === null ? null : diff(from, targetVersion);
  if (release === null) return { targetVersion };
  if (release === 'major' || release === 'premajor') return { targetVersion, update: 'major' };
  if (release === 'minor' || release === 'preminor') return { targetVersion, update: 'minor' };
  return { targetVersion, update: 'patch' };
}
