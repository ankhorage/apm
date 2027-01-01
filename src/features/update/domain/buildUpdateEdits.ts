import type { ApmUpdateCandidate, ApmUpdateEdit } from '../../../types/update-repository.js';

import { rewriteDeclaredRange } from './rewriteDeclaredRange.js';

/*** Keep only the declarations whose range moves to reach its resolved target. */
export function buildUpdateEdits(
  candidates: readonly ApmUpdateCandidate[],
  targets: readonly (string | undefined)[],
): readonly ApmUpdateEdit[] {
  return candidates.flatMap((candidate, index): readonly ApmUpdateEdit[] => {
    const target = targets.at(index);
    if (target === undefined) return [];
    const targetRange = rewriteDeclaredRange(candidate, target);
    const { kind, manifestPath, name, range } = candidate;
    return targetRange === range ? [] : [{ kind, manifestPath, name, range, targetRange }];
  });
}
