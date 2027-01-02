import type {
  ApmCoordinatedRepository,
  ApmCoordinationBlocker,
  ApmCoordinationRound,
} from '../../../types/coordinate-updates.js';
import type { ApmReleaseOrder } from '../../../types/release-order.js';
import { planReleaseOrder } from '../../release-order/domain/planReleaseOrder.js';

interface RoundInput {
  readonly failed: ReadonlySet<string>;
  readonly publishedVersions: Readonly<Record<string, string>>;
  readonly repositories: readonly ApmCoordinatedRepository[];
}

type Waits = ReadonlyMap<string, readonly string[]>;

/***
 * Choose the repositories which may proceed now from current repository and registry evidence.
 *
 * A repository with an unpublished release only waits for it. Every other pending repository waits
 * until nothing it directly or transitively consumes is still pending or failed.
 */
export function planCoordinationRound({
  repositories,
  publishedVersions,
  failed,
}: RoundInput): ApmCoordinationRound {
  const pending = repositories.filter(
    ({ edits, lockfileDigest, unreleased }) =>
      edits.length > 0 || lockfileDigest !== undefined || unreleased.length > 0,
  );
  const order = planReleaseOrder({
    packages: repositories.flatMap(({ packages }) => packages),
    publishedVersions,
    upstream: [],
    changes: pending.map(({ repository, releases, unreleased }) => ({
      repository,
      releases: unreleased.length > 0 ? unreleased : releases,
    })),
  });
  const waits = toWaits(order);
  const open = new Set(pending.map(({ repository }) => repository));
  const unplannable = new Map(
    order.blocked
      .filter(({ reason }) => reason !== 'upstream-blocked')
      .map(({ repository, reason, evidence }) => [repository, `${reason}: ${evidence.join(', ')}`]),
  );
  const candidates = pending.filter(({ repository }) => !failed.has(repository));
  const ready = candidates.filter(
    ({ repository, unreleased }) =>
      unreleased.length > 0 ||
      (!unplannable.has(repository) &&
        collectProviders(repository, waits).every((provider) => !open.has(provider))),
  );
  const blocked = candidates
    .filter((candidate) => !ready.includes(candidate))
    .map(({ repository }): ApmCoordinationBlocker => {
      const providers = collectProviders(repository, waits).filter((name) => open.has(name));
      return {
        repository,
        reason: unplannable.get(repository) ?? `Waits for ${providers.sort().join(', ')}.`,
      };
    });
  return { ready, blocked };
}

/*** Read the direct prerequisites of every planned or stuck repository. */
function toWaits({ waves, blocked }: ApmReleaseOrder): Waits {
  return new Map([
    ...waves.flat().map(({ repository, waitsFor }) => [repository, waitsFor] as const),
    ...blocked
      .filter(({ reason }) => reason !== 'unavailable-version')
      .map(({ repository, evidence }) => [repository, evidence] as const),
  ]);
}

/*** Collect every repository which one repository directly or transitively consumes. */
function collectProviders(repository: string, waits: Waits): readonly string[] {
  const visit = (current: string, seen: ReadonlySet<string>): ReadonlySet<string> =>
    (waits.get(current) ?? []).reduce<ReadonlySet<string>>(
      (found, next) => (found.has(next) ? found : visit(next, new Set([...found, next]))),
      seen,
    );
  return [...visit(repository, new Set())].filter((provider) => provider !== repository);
}
