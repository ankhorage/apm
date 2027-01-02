import type {
  ApmPlanBlocker,
  ApmPlanPolicy,
  ApmPlanPorts,
  ApmPlanResolutionResult,
  ApmPlanTargetSelectionResult,
} from '../../../types/plan.js';
import type { ApmStatusResult } from '../../../types/status.js';
import { listRejectedMaximalVersions } from '../domain/listRejectedMaximalVersions.js';

const MAX_ATTEMPTS = 8;

interface MaximalEvidence {
  readonly blockers: readonly ApmPlanBlocker[];
  readonly resolutions: readonly ApmPlanResolutionResult[];
}

interface MaximalAttemptsInput<Evidence> {
  readonly policy: ApmPlanPolicy;
  readonly ports: ApmPlanPorts;
  readonly status: ApmStatusResult;
  /** Withhold executable changes of a graph which is not compatible. */
  readonly block: (evidence: Evidence, blockers: readonly ApmPlanBlocker[]) => Evidence;
  /** Resolve one selected target set natively. */
  readonly resolveAsync: (selection: ApmPlanTargetSelectionResult) => Promise<Evidence>;
}

/*** Retry maximal selection without the versions which native resolution disproved. */
export async function runMaximalAttemptsAsync<Evidence extends MaximalEvidence>(
  input: MaximalAttemptsInput<Evidence>,
  excluded: ReadonlySet<string> = new Set(),
  attempt = 1,
): Promise<Evidence> {
  const { ports, policy, status } = input;
  const selection =
    ports.maximal === undefined
      ? { targets: [], blockers: [unavailableBlocker()] }
      : await ports.maximal.selectAsync({ status, policy, excluded });
  const evidence = await input.resolveAsync(selection);
  const disproved = listRejectedMaximalVersions(evidence.resolutions, selection.targets);
  if (disproved.evidence.length === 0) return evidence;
  const rejected = disproved.rejected.filter((entry) => !excluded.has(entry));
  if (rejected.length > 0 && attempt < MAX_ATTEMPTS) {
    return runMaximalAttemptsAsync(input, new Set([...excluded, ...rejected]), attempt + 1);
  }
  if (evidence.blockers.length > 0) return evidence;
  return input.block(evidence, [
    {
      code: 'plan.peer-conflict',
      scope: { kind: 'project' },
      evidence: [...disproved.evidence, ...excluded],
      reason: 'Native resolution could not produce a compatible maximal dependency graph.',
    },
  ]);
}

/*** Explain a maximal request on a host without registry compatibility evidence. */
function unavailableBlocker(): ApmPlanBlocker {
  return {
    code: 'plan.maximal-incomplete',
    scope: { kind: 'project' },
    evidence: [],
    reason: 'No maximal selection adapter is available for this host.',
  };
}
