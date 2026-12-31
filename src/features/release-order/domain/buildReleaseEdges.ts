import type { ApmReleasePackage } from '../../../types/release-order.js';
import type { ApmUpdateDeclaration } from '../../../types/update-repository.js';

interface EdgeDeclaration {
  readonly from: ApmReleasePackage;
  readonly kind: ApmUpdateDeclaration['kind'];
  readonly packageName: string;
}

type Edges = ReadonlyMap<string, ReadonlySet<string>>;

const RANK = new Map<ApmUpdateDeclaration['kind'], number>([
  ['dependency', 0],
  ['optional', 0],
  ['peer', 1],
  ['peer-optional', 1],
  ['development', 2],
]);

/***
 * Order repositories behind the releases they consume.
 *
 * Runtime and optional edges are always kept, so a genuine cycle stays visible. Peer and then
 * development edges are added only while they cannot create an artificial cycle.
 */
export function buildReleaseEdges(
  affected: ReadonlyMap<string, readonly EdgeDeclaration[]>,
  releasing: ReadonlySet<string>,
  packages: readonly ApmReleasePackage[],
): Edges {
  const candidates = [...affected]
    .flatMap(([consumer, declarations]) =>
      declarations.flatMap(({ kind, packageName }) => {
        const provider = packages.find(({ name }) => name === packageName)?.repository;
        return provider !== undefined && releasing.has(packageName) && affected.has(provider)
          ? [{ consumer, provider, rank: RANK.get(kind) ?? 0 }]
          : [];
      }),
    )
    .sort(
      (left, right) =>
        left.rank - right.rank ||
        `${left.consumer} ${left.provider}`.localeCompare(`${right.consumer} ${right.provider}`),
    );
  return candidates.reduce<Edges>((edges, { consumer, provider, rank }) => {
    if (rank > 0 && reaches(edges, provider, consumer)) return edges;
    return new Map(edges).set(consumer, new Set([...(edges.get(consumer) ?? []), provider]));
  }, new Map());
}

/*** Decide whether one repository already waits, directly or transitively, for another. */
function reaches(
  edges: Edges,
  from: string,
  to: string,
  visited: ReadonlySet<string> = new Set(),
): boolean {
  if (from === to) return true;
  if (visited.has(from)) return false;
  return [...(edges.get(from) ?? [])].some((next) =>
    reaches(edges, next, to, new Set([...visited, from])),
  );
}
