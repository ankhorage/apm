import type {
  ApmCoordinatedRepository,
  ApmCoordinateUpdatesInput,
  ApmCoordinateUpdatesPorts,
  ApmCoordinateUpdatesResult,
  ApmCoordinationBlocker,
} from '../../../types/coordinate-updates.js';
import { parseDependencyDeclaration } from '../../update/domain/parseDependencyDeclaration.js';
import { planCoordinationRound } from '../domain/planCoordinationRound.js';

import { completeRepositoryAsync } from './completeRepositoryAsync.js';

interface CoordinationProgress {
  readonly completed: ApmCoordinateUpdatesResult['completed'];
  readonly failed: ReadonlyMap<string, string>;
  /** Signatures of the merged candidates, which must not become pending again. */
  readonly merged: ReadonlySet<string>;
  /** Packages released during this run, which their consumers update as well. */
  readonly propagated: readonly string[];
}

type RepositoryRead = ApmCoordinationBlocker | { readonly state: ApmCoordinatedRepository };

type RepositoryOutcome =
  | ApmCoordinationBlocker
  | {
      readonly completed: ApmCoordinateUpdatesResult['completed'][number];
      readonly signature: string | undefined;
    };

/***
 * Reconcile the selected repositories until they are current.
 *
 * Every round re-reads the default branches and the registry, runs the independent ready
 * repositories in parallel and re-plans. A failure blocks only the repositories which consume the
 * failed one.
 */
export function coordinateUpdatesAsync(
  input: ApmCoordinateUpdatesInput,
  ports: ApmCoordinateUpdatesPorts,
): Promise<ApmCoordinateUpdatesResult> {
  return reconcileAsync(input, ports, {
    completed: [],
    failed: new Map(),
    propagated: [],
    merged: new Set(),
  });
}

/*** Run one round and continue while any repository can still make progress. */
async function reconcileAsync(
  input: ApmCoordinateUpdatesInput,
  ports: ApmCoordinateUpdatesPorts,
  progress: CoordinationProgress,
): Promise<ApmCoordinateUpdatesResult> {
  const { repositories, unreadable } = await readRepositoriesAsync(input, ports, progress);
  const publishedVersions = await ports.readPublishedVersionsAsync(
    listInternalPackages(repositories),
  );
  const failed = new Map([...progress.failed, ...unreadable]);
  const round = planCoordinationRound({
    repositories,
    publishedVersions,
    failed: new Set(failed.keys()),
  });
  if (round.ready.length === 0) {
    return { completed: progress.completed, blocked: [...toBlockers(failed), ...round.blocked] };
  }
  const outcomes = await Promise.all(
    round.ready.map((repository) => runRepositoryAsync(input, ports, progress, repository)),
  );
  const done = outcomes.flatMap((outcome) => ('completed' in outcome ? [outcome] : []));
  const errors = outcomes.flatMap((outcome) =>
    'reason' in outcome ? [[outcome.repository, outcome.reason] as const] : [],
  );
  return reconcileAsync(input, ports, {
    completed: [...progress.completed, ...done.map(({ completed }) => completed)],
    failed: new Map([...failed, ...errors]),
    propagated: [
      ...new Set([...progress.propagated, ...done.flatMap(({ completed }) => completed.releases)]),
    ],
    merged: new Set([
      ...progress.merged,
      ...done.flatMap(({ signature }) => (signature === undefined ? [] : [signature])),
    ]),
  });
}

/*** Read every selected repository; one unreadable repository does not stop the others. */
async function readRepositoriesAsync(
  { repositories, selector }: ApmCoordinateUpdatesInput,
  ports: ApmCoordinateUpdatesPorts,
  { failed, propagated }: CoordinationProgress,
): Promise<{
  readonly repositories: readonly ApmCoordinatedRepository[];
  readonly unreadable: ReadonlyMap<string, string>;
}> {
  const results = await Promise.all(
    repositories.map(async (repository): Promise<RepositoryRead> => {
      try {
        return { state: await ports.readRepositoryAsync(repository, selector, propagated) };
      } catch (error) {
        return { repository, reason: failed.get(repository) ?? toReason(error) };
      }
    }),
  );
  return {
    repositories: results.flatMap((result) => ('state' in result ? [result.state] : [])),
    unreadable: new Map(
      results.flatMap((result) =>
        'reason' in result ? [[result.repository, result.reason] as const] : [],
      ),
    ),
  };
}

/*** Complete one ready repository and turn its failure into a reported blocker. */
async function runRepositoryAsync(
  input: ApmCoordinateUpdatesInput,
  ports: ApmCoordinateUpdatesPorts,
  { propagated, merged }: CoordinationProgress,
  state: ApmCoordinatedRepository,
): Promise<RepositoryOutcome> {
  const { repository, edits, unreleased } = state;
  const signature = unreleased.length > 0 ? undefined : `${repository} ${JSON.stringify(edits)}`;
  try {
    if (signature !== undefined && merged.has(signature)) {
      throw new Error('The merged candidate did not make the repository current.');
    }
    const completed = await completeRepositoryAsync(ports, state, input.selector, propagated);
    return { completed, signature };
  } catch (error) {
    return { repository, reason: toReason(error) };
  }
}

/*** Name the packages whose published version decides the order. */
function listInternalPackages(
  repositories: readonly ApmCoordinatedRepository[],
): readonly string[] {
  const manifests = repositories.flatMap(({ packages }) => packages);
  const owned = manifests.flatMap(({ isPrivate, name }) =>
    isPrivate || name === undefined ? [] : [name],
  );
  const declared = manifests.flatMap(({ declarations }) =>
    declarations
      .map((declaration) => parseDependencyDeclaration(declaration).packageName)
      .filter((name) => owned.includes(name) || name.startsWith('@ankhorage/')),
  );
  return [...new Set([...owned, ...declared])].sort();
}

/*** Report recorded failures in the shared blocker shape. */
function toBlockers(failed: ReadonlyMap<string, string>): readonly ApmCoordinationBlocker[] {
  return [...failed].map(([repository, reason]) => ({ repository, reason }));
}

/*** Keep the diagnostic of an unknown thrown value. */
function toReason(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
