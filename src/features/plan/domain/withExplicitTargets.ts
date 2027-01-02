import type { ApmPlanTargetSelectionResult } from '../../../types/plan.js';

/*** Let explicit owner selections replace the maximal target of the same declaration. */
export function withExplicitTargets(
  maximal: ApmPlanTargetSelectionResult,
  explicit: ApmPlanTargetSelectionResult,
): ApmPlanTargetSelectionResult {
  const overridden = new Set(
    explicit.targets.map(({ installRootId, name }) => `${installRootId}\0${name}`),
  );
  return {
    targets: [
      ...explicit.targets,
      ...maximal.targets.filter(
        ({ installRootId, name }) => !overridden.has(`${installRootId}\0${name}`),
      ),
    ],
    held: (maximal.held ?? []).filter(
      ({ installRootId, name }) => !overridden.has(`${installRootId}\0${name}`),
    ),
    blockers: [...maximal.blockers, ...explicit.blockers],
  };
}
