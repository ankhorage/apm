import { satisfies } from 'semver';

import type {
  ApmJointResolution,
  ApmResolutionConflict,
  ApmResolutionPeer,
  ApmResolutionVariable,
  ApmResolutionVersion,
} from '../../../types/resolution.js';

const DEFAULT_SEARCH_BUDGET = 20_000;

/***
 * Choose one mutually peer-compatible version per package.
 *
 * The result is the lexicographically newest solution, deciding `@ankhorage/*` packages first and
 * then all others by name. The search is exhaustive within its budget; an exhausted budget is
 * reported instead of being presented as a solution or as proof that none exists.
 */
export function solveJointVersions(
  variables: readonly ApmResolutionVariable[],
  budget: number = DEFAULT_SEARCH_BUDGET,
): ApmJointResolution {
  const ordered = [...variables].sort(
    (left, right) => rank(left.name) - rank(right.name) || (left.name < right.name ? -1 : 1),
  );
  const search: SearchState = { remaining: budget };
  const solution = assign(ordered, new Map(), search);
  if (solution !== undefined) return { versions: solution, conflicts: [] };
  return { versions: new Map(), conflicts: [describeFailure(search)] };
}

interface SearchState {
  remaining: number;
  conflict?: { readonly evidence: readonly string[]; readonly name: string };
}

/*** Assign the next package and forward-check the remaining domains before descending. */
function assign(
  remaining: readonly ApmResolutionVariable[],
  selected: ReadonlyMap<string, string>,
  search: SearchState,
): ReadonlyMap<string, string> | undefined {
  const [variable, ...rest] = remaining;
  if (variable === undefined) return selected;
  const tryVersion = (index: number): ReadonlyMap<string, string> | undefined => {
    const candidate = variable.versions.at(index);
    if (candidate === undefined || search.remaining <= 0) return undefined;
    search.remaining -= 1;
    const narrowed = rest.map((other) => narrow(other, variable, candidate, search));
    const solution = narrowed.some(({ versions }) => versions.length === 0)
      ? undefined
      : assign(narrowed, new Map(selected).set(variable.name, candidate.version), search);
    return solution ?? tryVersion(index + 1);
  };
  return tryVersion(0);
}

/*** Keep only the versions of another package which accept, and are accepted by, one choice. */
function narrow(
  other: ApmResolutionVariable,
  chosen: ApmResolutionVariable,
  version: ApmResolutionVersion,
  search: SearchState,
): ApmResolutionVariable {
  // Conflicts between two packages which may not move already exist and are not introduced here.
  if (other.fixed && chosen.fixed) return other;
  const versions = other.versions.filter(
    (candidate) =>
      accepts(version, other.name, candidate.version) &&
      accepts(candidate, chosen.name, version.version),
  );
  if (versions.length === 0) {
    search.conflict = {
      name: other.name,
      evidence: [
        `${chosen.name}@${version.version}`,
        ...conflictRanges(chosen.name, version, other),
      ],
    };
  }
  return { ...other, versions };
}

/*** Read one declared peer requirement. */
function findPeer({ peers }: ApmResolutionVersion, name: string): ApmResolutionPeer | undefined {
  return Object.entries(peers).find(([peerName]) => peerName === name)?.[1];
}

/*** Check one declared peer requirement against a selected version. */
function accepts(version: ApmResolutionVersion, peerName: string, peerVersion: string): boolean {
  const peer = findPeer(version, peerName);
  return peer === undefined || satisfies(peerVersion, peer.range, { includePrerelease: true });
}

/*** Name the peer ranges which made two packages incompatible. */
function conflictRanges(
  chosenName: string,
  version: ApmResolutionVersion,
  other: ApmResolutionVariable,
): readonly string[] {
  const required = findPeer(version, other.name);
  return [
    ...(required === undefined ? [] : [`requires ${other.name}@${required.range}`]),
    ...other.versions.slice(0, 3).flatMap((candidate) => {
      const peer = findPeer(candidate, chosenName);
      return peer === undefined
        ? []
        : [`${other.name}@${candidate.version} requires ${chosenName}@${peer.range}`];
    }),
  ];
}

/*** Turn the last observed incompatibility into an honest failure result. */
function describeFailure({ remaining, conflict }: SearchState): ApmResolutionConflict {
  const exhausted = remaining <= 0;
  return {
    code: exhausted ? 'incomplete-search' : 'unsatisfiable',
    name: conflict?.name ?? 'dependencies',
    evidence: conflict?.evidence ?? [],
    reason: exhausted
      ? 'The compatibility search exceeded its budget before a complete solution was found.'
      : 'No jointly peer-compatible version combination exists under the current constraints.',
  };
}

/*** Decide Ankhorage packages before external ones. */
function rank(name: string): number {
  return name.startsWith('@ankhorage/') ? 0 : 1;
}
