import {
  compare,
  gte,
  maxSatisfying,
  minVersion,
  prerelease,
  satisfies,
  valid,
  validRange,
} from 'semver';

import type {
  ApmRegistryPackageVersions,
  ApmResolutionConflict,
  ApmResolutionDeclaration,
  ApmResolutionEnvironment,
  ApmResolutionPolicy,
  ApmResolutionVariable,
  ApmResolutionVersion,
} from '../../../types/resolution.js';
import { resolveAllowedVersions } from '../../update/domain/resolveAllowedVersions.js';

export interface BuildResolutionVariableInput {
  readonly declarations: readonly ApmResolutionDeclaration[];
  readonly environment: ApmResolutionEnvironment;
  readonly excluded: ReadonlySet<string>;
  readonly name: string;
  readonly policy: ApmResolutionPolicy;
  readonly published: ApmRegistryPackageVersions;
  /** Hold a package with no admissible release instead of reporting a conflict. */
  readonly holdUnmovable?: boolean;
  /** Keep the current version and only contribute its peer constraints. */
  readonly pinned?: boolean;
}

/***
 * Limit one package to the versions policy permits.
 *
 * Nothing below the current floor is admissible. Required Ankhorage packages admit only the latest
 * release; other packages admit stable releases up to the latest tag within owner and Expo ranges.
 */
export function buildResolutionVariable(
  input: BuildResolutionVariableInput,
): ApmResolutionConflict | ApmResolutionVariable | undefined {
  const { name, published, excluded } = input;
  const floor = currentFloor(input.declarations);
  if (floor === undefined) return undefined;
  const ranges = input.declarations.map(({ versionRange }) =>
    resolveAllowedVersions(input.policy.repository ?? '', name, versionRange),
  );
  const isFixed = input.pinned === true || ranges.includes(undefined);
  if (isFixed) return fixedVariable(input);
  const isMandatory = input.policy.latestAnkhorage && name.startsWith('@ankhorage/');
  const limits = [
    ...ranges.filter((range) => range !== undefined),
    ...Object.entries(input.environment.expoRanges ?? {}).flatMap(([expoName, range]) =>
      expoName === name ? [range] : [],
    ),
  ];
  const versions = published.versions
    .filter((candidate) =>
      isStableCandidate(candidate, published.latestVersion, floor, isMandatory),
    )
    .filter(({ version }) => !isMandatory || version === published.latestVersion)
    .filter(({ version }) => limits.every((range) => satisfies(version, range)))
    .filter(({ nodeEngine }) => satisfiesEngine(input.environment.nodeVersion, nodeEngine))
    .filter(({ version }) => !excluded.has(`${name}@${version}`))
    .sort((left, right) => compare(right.version, left.version));
  // A prerelease with no newer stable release stays where it is instead of blocking the graph.
  if (versions.length === 0 && (input.holdUnmovable === true || prerelease(floor) !== null)) {
    return fixedVariable(input);
  }
  if (versions.length > 0) {
    const current = fixedVariable(input)?.current;
    return { name, fixed: false, versions, ...(current === undefined ? {} : { current }) };
  }
  return {
    code: 'unsatisfiable',
    name,
    evidence: [
      `current:${floor}`,
      `latest:${published.latestVersion ?? 'unknown'}`,
      ...limits.map((range) => `allowed:${range}`),
      ...[...excluded].filter((entry) => entry.startsWith(`${name}@`)),
    ],
    reason: isMandatory
      ? 'The mandatory latest release is unavailable or incompatible.'
      : 'No stable version satisfies the owner constraints without a downgrade.',
  };
}

/*** Name the highest version any declaration or the lockfile already requires. */
function currentFloor(declarations: readonly ApmResolutionDeclaration[]): string | undefined {
  return declarations
    .flatMap(({ lockedVersion, versionRange }) => [
      minVersion(versionRange)?.version,
      ...(lockedVersion === undefined || valid(lockedVersion) === null ? [] : [lockedVersion]),
    ])
    .filter((version) => version !== undefined)
    .sort(compare)
    .at(-1);
}

/***
 * Represent a package this operation must not move by the version it currently installs.
 *
 * Without lockfile evidence that is the newest release every declaration admits. A package whose
 * current release cannot be identified contributes no constraint.
 */
function fixedVariable({
  name,
  declarations,
  published,
}: BuildResolutionVariableInput): ApmResolutionVariable | undefined {
  const locked = declarations.find(({ lockedVersion }) => lockedVersion !== undefined);
  const admitted = published.versions
    .map(({ version }) => version)
    .filter((version) =>
      declarations.every(({ versionRange }) => satisfies(version, versionRange)),
    );
  const current = locked?.lockedVersion ?? maxSatisfying(admitted, '*');
  const versions = published.versions.filter(({ version }) => version === current);
  const [installed] = versions;
  return installed === undefined ? undefined : { name, fixed: true, versions, current: installed };
}

/*** Accept stable, undeprecated releases between the current floor and the latest tag. */
function isStableCandidate(
  { version, deprecated }: ApmResolutionVersion,
  latestVersion: string | undefined,
  floor: string,
  isMandatory: boolean,
): boolean {
  if (prerelease(version) !== null || !gte(version, floor)) return false;
  if (version === floor) return true;
  const isWithdrawn = deprecated === true && !isMandatory;
  return !isWithdrawn && (latestVersion === undefined || gte(latestVersion, version));
}

/*** Treat a missing or unparsable engine declaration as unrestricted. */
function satisfiesEngine(nodeVersion: string | undefined, range: string | undefined): boolean {
  if (nodeVersion === undefined || range === undefined) return true;
  return validRange(range) === null || satisfies(nodeVersion, range);
}
