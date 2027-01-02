import { gt, maxSatisfying, valid, validRange } from 'semver';

import type { ApmPlanBlocker } from '../../../types/plan.js';
import type { ApmLockedPackageEvidence } from '../../../types/status.js';

/***
 * Report transitive packages which a fresh resolution moved back without a reason.
 *
 * A dependency edge is compared between the same dependent and dependency names. An older version is
 * a silent downgrade when the new requested range still accepts a newer version the edge had before.
 * An older version which the range demands, because a newer parent asks for an older dependency, is
 * legitimate and not reported.
 */
export function listUnjustifiedDowngrades(
  previous: readonly ApmLockedPackageEvidence[],
  resolved: readonly ApmLockedPackageEvidence[],
): readonly ApmPlanBlocker[] {
  const before = listEdges(previous);
  const known = new Map(
    [...new Set(before.map(({ key }) => key))].map((key) => [
      key,
      before.filter((edge) => edge.key === key).map(({ version }) => version),
    ]),
  );
  const blockers = listEdges(resolved).flatMap(({ key, dependent, name, requested, version }) => {
    if (validRange(requested) === null) return [];
    const kept = maxSatisfying(known.get(key) ?? [], requested);
    if (kept === null || !gt(kept, version)) return [];
    return [
      {
        code: 'plan.downgrade-not-allowed' as const,
        scope: { kind: 'package' as const, id: name },
        evidence: [`${dependent} requires ${name}@${requested}: ${kept} -> ${version}`],
        reason: 'The fresh resolution would silently downgrade a transitive dependency.',
      },
    ];
  });
  return [...new Map(blockers.map((item) => [item.evidence.join(), item])).values()];
}

interface Edge {
  readonly dependent: string;
  readonly key: string;
  readonly name: string;
  readonly requested: string;
  readonly version: string;
}

/*** Flatten a lock graph into its resolved dependency edges. */
function listEdges(packages: readonly ApmLockedPackageEvidence[]): readonly Edge[] {
  const versions = new Map(packages.map(({ id, version }) => [id, version]));
  return packages.flatMap((dependent) =>
    dependent.dependencies.flatMap(({ name, requested, packageId }): readonly Edge[] => {
      const version = packageId === undefined ? undefined : versions.get(packageId);
      if (version === undefined || valid(version) === null) return [];
      const key = `${dependent.name}\0${name}`;
      return [{ key, dependent: dependent.name, name, requested, version }];
    }),
  );
}
