import type {
  ApmReleaseBlocker,
  ApmReleaseOrder,
  ApmReleaseOrderInput,
  ApmReleaseStep,
} from '../../../types/release-order.js';

import { buildReleaseEdges } from './buildReleaseEdges.js';
import { collectAffectedRepositories } from './collectAffectedRepositories.js';

/***
 * Plan consolidated bottom-up update waves from current manifests and published versions.
 *
 * Each affected repository appears once. Genuine cycles and unpublished internal dependencies are
 * reported while unrelated branches still proceed.
 */
export function planReleaseOrder(input: ApmReleaseOrderInput): ApmReleaseOrder {
  const { affected, releasing } = collectAffectedRepositories(input);
  const edges = buildReleaseEdges(affected, releasing, input.packages);
  const published = new Set(Object.keys(input.publishedVersions));
  const unavailable: readonly ApmReleaseBlocker[] = [...affected].flatMap(
    ([repository, declarations]) => {
      const missing = declarations
        .map(({ packageName }) => packageName)
        .filter((packageName) => !published.has(packageName));
      return missing.length === 0
        ? []
        : [{ repository, reason: 'unavailable-version', evidence: sortedUnique(missing) }];
    },
  );
  const unavailableNames = new Set(unavailable.map(({ repository }) => repository));
  const steps: readonly ApmReleaseStep[] = [...affected]
    .filter(([repository]) => !unavailableNames.has(repository))
    .map(([repository, declarations]) => ({
      repository,
      dependencies: sortedUnique(declarations.map(({ packageName }) => packageName)),
      releases: sortedUnique(
        declarations.flatMap(({ from }) =>
          from.name !== undefined && releasing.has(from.name) ? [from.name] : [],
        ),
      ),
      waitsFor: sortedUnique([...(edges.get(repository) ?? [])]),
    }));
  const waves = toWaves(steps, new Set());
  const planned = new Set(waves.flat().map(({ repository }) => repository));
  const stuck = steps.filter(({ repository }) => !planned.has(repository));
  return {
    waves,
    blocked: [...unavailable, ...stuck.map((step) => toBlocker(step, stuck))].sort((left, right) =>
      left.repository.localeCompare(right.repository),
    ),
  };
}

/*** Group every step whose prerequisites are settled into the next parallel wave. */
function toWaves(
  steps: readonly ApmReleaseStep[],
  settled: ReadonlySet<string>,
): readonly (readonly ApmReleaseStep[])[] {
  const ready = steps.filter(
    ({ repository, waitsFor }) =>
      !settled.has(repository) && waitsFor.every((provider) => settled.has(provider)),
  );
  if (ready.length === 0) return [];
  const next = new Set([...settled, ...ready.map(({ repository }) => repository)]);
  return [ready, ...toWaves(steps, next)];
}

/*** Distinguish members of a dependency cycle from repositories merely behind a blocker. */
function toBlocker(step: ApmReleaseStep, stuck: readonly ApmReleaseStep[]): ApmReleaseBlocker {
  const { repository, waitsFor } = step;
  const visit = (current: string, visited: ReadonlySet<string>): boolean =>
    (stuck.find((candidate) => candidate.repository === current)?.waitsFor ?? []).some(
      (next) =>
        next === repository || (!visited.has(next) && visit(next, new Set([...visited, next]))),
    );
  return {
    repository,
    reason: visit(repository, new Set()) ? 'cycle' : 'upstream-blocked',
    evidence: waitsFor,
  };
}

/*** Keep deterministic unique names independently of manifest ordering. */
function sortedUnique(values: readonly string[]): readonly string[] {
  return [...new Set(values)].sort();
}
