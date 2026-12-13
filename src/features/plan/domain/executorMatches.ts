import type { ApmPlanExecutorIdentity } from '../../../types/plan.js';

/*** Compare every executor field frozen into a reviewed plan against the current executor. */
export function executorMatches(
  planned: ApmPlanExecutorIdentity,
  current: ApmPlanExecutorIdentity,
): boolean {
  return (
    planned.apmVersion === current.apmVersion &&
    planned.runtime === current.runtime &&
    planned.runtimeVersion === current.runtimeVersion
  );
}
