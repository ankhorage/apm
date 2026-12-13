import type { ApmPlanResolutionResult } from '../../../types/plan.js';

/*** Return the declared planning effects for lockfile-only package-manager resolution. */
export function createPlanResolutionEffects(): ApmPlanResolutionResult['effects'] {
  return {
    projectWrites: false,
    lifecycleScripts: false,
    network: 'allowed',
    cache: 'manager-default',
  };
}
