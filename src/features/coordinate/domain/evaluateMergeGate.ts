import type { ApmMergeDecision, ApmPullState } from '../../../types/coordinate-updates.js';

const ALLOWED_CONCLUSIONS = new Set(['neutral', 'skipped', 'success']);
const FAILED_STATES = new Set(['error', 'failure']);

/***
 * Apply the canonical trusted automerge rules to one observation of the exact candidate head.
 *
 * Merging requires a successful `validate` check from GitHub Actions, no failing or pending check
 * or status, no conflicts and no open review finding.
 */
export function evaluateMergeGate(state: ApmPullState, expectedHead: string): ApmMergeDecision {
  const finding = findPullFinding(state, expectedHead);
  if (finding !== undefined) return { action: 'block', reason: finding };

  const checks = latestChecks(state);
  const statuses = latestStatuses(state);
  const failedCheck = checks.find(
    ({ status, conclusion }) =>
      status === 'completed' && !ALLOWED_CONCLUSIONS.has(conclusion ?? ''),
  );
  if (failedCheck !== undefined) {
    return { action: 'block', reason: `CI failed: ${failedCheck.name}.` };
  }
  if (statuses.some((value) => FAILED_STATES.has(value))) {
    return { action: 'block', reason: 'CI failed: a commit status reports a failure.' };
  }

  const isValidated = checks.some(
    ({ app, name, conclusion }) =>
      app === 'github-actions' && name === 'validate' && conclusion === 'success',
  );
  const isPending =
    !isValidated ||
    checks.some(({ status }) => status !== 'completed') ||
    statuses.includes('pending');
  if (isPending || state.mergeable !== true) return { action: 'wait' };

  return state.changesRequested || state.unresolvedThreads
    ? { action: 'block', reason: 'The pull request has unresolved review findings.' }
    : { action: 'merge' };
}

/*** Name the pull request condition which rules out merging, independently of CI. */
function findPullFinding(state: ApmPullState, expectedHead: string): string | undefined {
  if (!state.open) return 'The pull request was closed without merging.';
  if (state.draft) return 'The pull request is a draft.';
  if (!state.sameRepository) return 'The pull request head belongs to another repository.';
  if (state.headSha !== expectedHead) return 'The pull request head changed while waiting.';
  return state.mergeable === false ? 'The pull request has merge conflicts.' : undefined;
}

/*** Keep only the newest run of every check. */
function latestChecks({ checks }: ApmPullState): ApmPullState['checks'] {
  const newest = new Map(
    [...checks]
      .filter(({ name }) => !name.startsWith('changeset /'))
      .sort((left, right) => left.id - right.id)
      .map((check) => [`${check.app ?? 'unknown'}:${check.name}`, check]),
  );
  return [...newest.values()];
}

/*** Keep only the newest state of every commit status context. */
function latestStatuses({ statuses }: ApmPullState): readonly string[] {
  const newest = new Map([...statuses].reverse().map(({ context, state }) => [context, state]));
  return [...newest.values()];
}
