import type {
  ApmCandidatePull,
  ApmCoordinatedRepository,
  ApmCoordinateUpdatesPorts,
  ApmCoordinateUpdatesResult,
} from '../../../types/coordinate-updates.js';
import type { ApmUpdateSelector } from '../../../types/update-repository.js';
import { evaluateMergeGate } from '../domain/evaluateMergeGate.js';

/** Thirty minutes of observations at the host's fifteen second pace. */
const MAX_OBSERVATIONS = 120;
/** Refused merges tolerated while GitHub settles a moved base. */
const MAX_MERGE_ATTEMPTS = 6;

/***
 * Take one ready repository to its verified end state.
 *
 * A pending release is only awaited. Otherwise the grouped candidate is published, merged under the
 * trusted automerge rules and, when it releases packages, verified in the registry.
 */
export async function completeRepositoryAsync(
  ports: ApmCoordinateUpdatesPorts,
  state: ApmCoordinatedRepository,
  selector: ApmUpdateSelector,
  propagated: readonly string[],
): Promise<ApmCoordinateUpdatesResult['completed'][number]> {
  const { repository, releases, unreleased } = state;
  if (unreleased.length > 0) {
    await awaitReleaseAsync(ports, repository, selector);
    // A named update does not pull unrelated releases into consumers.
    const isUnrelated = selector.kind === 'package' && !unreleased.includes(selector.name);
    return { repository, releases: isUnrelated ? [] : unreleased };
  }
  const pull = await ports.publishCandidateAsync(state, selector, propagated);
  await mergeWhenGreenAsync(ports, pull);
  if (releases.length > 0) await awaitReleaseAsync(ports, repository, selector);
  return { repository, pullRequest: pull.number, releases };
}

/*** Observe the exact candidate head until it is merged or definitely cannot be. */
async function mergeWhenGreenAsync(
  ports: ApmCoordinateUpdatesPorts,
  pull: ApmCandidatePull,
  remaining: number = MAX_OBSERVATIONS,
  attempts: number = MAX_MERGE_ATTEMPTS,
): Promise<void> {
  const state = await ports.readPullAsync(pull);
  if (state.merged && state.headSha === pull.headSha) return;
  const decision = evaluateMergeGate(state, pull.headSha);
  if (decision.action === 'block') throw new Error(`#${pull.number}: ${decision.reason}`);
  const refusal = decision.action === 'merge' ? await tryMergeAsync(ports, pull) : undefined;
  if (decision.action === 'merge' && refusal === undefined) return;
  if (remaining <= 1 || (refusal !== undefined && attempts <= 1)) {
    throw new Error(`#${pull.number}: ${refusal ?? 'Timed out waiting for CI.'}`);
  }
  await ports.waitAsync();
  const left = refusal === undefined ? attempts : attempts - 1;
  await mergeWhenGreenAsync(ports, pull, remaining - 1, left);
}

/*** Merge, returning a refusal such as a moved base so the gate is evaluated again. */
async function tryMergeAsync(
  ports: ApmCoordinateUpdatesPorts,
  pull: ApmCandidatePull,
): Promise<string | undefined> {
  try {
    await ports.mergePullAsync(pull);
    return undefined;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

/*** Wait until the default branch has no unpublished release left. */
async function awaitReleaseAsync(
  ports: ApmCoordinateUpdatesPorts,
  repository: string,
  selector: ApmUpdateSelector,
  remaining: number = MAX_OBSERVATIONS,
): Promise<void> {
  const { unreleased } = await ports.readRepositoryAsync(repository, selector, []);
  if (unreleased.length === 0) return;
  if (remaining <= 1) {
    throw new Error(`Timed out waiting for the npm release of ${unreleased.join(', ')}.`);
  }
  await ports.waitAsync();
  await awaitReleaseAsync(ports, repository, selector, remaining - 1);
}
