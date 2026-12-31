import { lt, minVersion, satisfies } from 'semver';

import type { ApmUpdateCandidate } from '../../../types/update-repository.js';

/***
 * Move one declaration to the target version without downgrading it.
 *
 * Caret, tilde and exact declarations keep their form. Peer declarations are widened so previously
 * supported versions stay supported.
 */
export function rewriteDeclaredRange(candidate: ApmUpdateCandidate, target: string): string {
  const { kind, packageName, range, versionRange } = candidate;
  const current = minVersion(versionRange);
  if (current === null || lt(target, current)) return range;
  const next = nextVersionRange(kind === 'peer' || kind === 'peer-optional', versionRange, target);
  if (next === versionRange) return range;
  return range === versionRange ? next : `npm:${packageName}@${next}`;
}

/*** Compute the semver range which admits the target in the style of the current declaration. */
function nextVersionRange(isPeer: boolean, versionRange: string, target: string): string {
  const operator = /^(\^|~|=)?v?\d+\.\d+\.\d+(?:-[\w.-]+)?$/u.exec(versionRange);
  if (isPeer) {
    if (satisfies(target, versionRange)) return versionRange;
    return `${versionRange} || ${operator === null ? '^' : (operator[1] ?? '')}${target}`;
  }
  if (operator !== null) return `${operator[1] ?? ''}${target}`;
  return satisfies(target, versionRange) ? versionRange : `^${target}`;
}
