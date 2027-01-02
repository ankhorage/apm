import type {
  ApmJointResolution,
  ApmPackageVersionsPort,
  ApmRegistryPackageVersions,
  ApmResolutionConflict,
  ApmResolutionDeclaration,
  ApmResolutionEnvironment,
  ApmResolutionPolicy,
  ApmResolutionVariable,
} from '../../../types/resolution.js';
import { buildResolutionVariable } from '../domain/buildResolutionVariable.js';
import {
  type CompatibilityLine,
  groupCompatibilityLines,
} from '../domain/groupCompatibilityLines.js';
import { solveJointVersions } from '../domain/solveJointVersions.js';

export interface ResolveJointDependenciesInput {
  readonly declarations: readonly ApmResolutionDeclaration[];
  readonly environment: ApmResolutionEnvironment;
  readonly policy: ApmResolutionPolicy;
  /** `name@version` choices already disproved by native resolution. */
  readonly excluded?: ReadonlySet<string>;
  /** Hold packages with no admissible release instead of failing. */
  readonly holdUnmovable?: boolean;
  /** Packages which stay at their current version and only constrain the others. */
  readonly pinned?: ReadonlySet<string>;
  /** Fall back to accepting peer violations the project already has. */
  readonly tolerateExisting?: boolean;
}

/***
 * Resolve all direct registry declarations of one dependency graph together.
 *
 * Missing registry evidence for a movable package fails the whole resolution, so an incomplete query
 * can never be presented as current. A pinned package without evidence only loses its constraint.
 */
export async function resolveJointDependenciesAsync(
  input: ResolveJointDependenciesInput,
  ports: ApmPackageVersionsPort,
): Promise<ApmJointResolution> {
  const lines = groupCompatibilityLines(input.declarations, input.policy.repository ?? '');
  const built = await Promise.all(lines.map((line) => buildAsync(line, input, ports)));
  const results = built.filter((result) => result !== undefined);
  const conflicts = results.filter(isConflict);
  if (conflicts.length > 0) return { versions: new Map(), conflicts };
  const variables = results.filter(
    (result): result is ApmResolutionVariable => !isConflict(result),
  );
  const strict = solveJointVersions(variables);
  return strict.conflicts.length === 0 || input.tolerateExisting !== true
    ? strict
    : solveJointVersions(variables, undefined, true);
}

/*** Read one package's published versions and restrict them by policy. */
async function buildAsync(
  { packageName, line, declarations }: CompatibilityLine,
  input: ResolveJointDependenciesInput,
  ports: ApmPackageVersionsPort,
): Promise<ApmResolutionConflict | ApmResolutionVariable | undefined> {
  const isPinned = input.pinned?.has(packageName) === true;
  let published: ApmRegistryPackageVersions;
  try {
    published = await ports.readVersionsAsync(packageName);
  } catch (error) {
    if (isPinned) return undefined;
    return {
      code: 'missing-evidence',
      name: packageName,
      evidence: [error instanceof Error ? error.message : 'unknown registry failure'],
      reason: 'Published version evidence is unavailable.',
    };
  }
  const built = buildResolutionVariable({
    name: packageName,
    published,
    declarations,
    environment: input.environment,
    policy: input.policy,
    excluded: input.excluded ?? new Set(),
    pinned: isPinned,
    ...(input.holdUnmovable === undefined ? {} : { holdUnmovable: input.holdUnmovable }),
  });
  if (built === undefined || isConflict(built)) return built;
  return {
    ...built,
    ...(line === undefined ? {} : { line }),
    manifestPaths: [...new Set(declarations.map(({ manifestPath }) => manifestPath))],
  };
}

/*** Distinguish a failed variable from a usable one. */
function isConflict(
  result: ApmResolutionConflict | ApmResolutionVariable,
): result is ApmResolutionConflict {
  return 'code' in result;
}
