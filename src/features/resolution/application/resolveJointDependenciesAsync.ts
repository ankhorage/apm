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
import { solveJointVersions } from '../domain/solveJointVersions.js';

export interface ResolveJointDependenciesInput {
  readonly declarations: readonly ApmResolutionDeclaration[];
  readonly environment: ApmResolutionEnvironment;
  readonly policy: ApmResolutionPolicy;
  /** `name@version` choices already disproved by native resolution. */
  readonly excluded?: ReadonlySet<string>;
  /** Packages which stay at their current version and only constrain the others. */
  readonly pinned?: ReadonlySet<string>;
}

/***
 * Resolve all direct registry declarations of one dependency graph together.
 *
 * Missing registry evidence for any package fails the whole resolution, so an incomplete query can
 * never be presented as current.
 */
export async function resolveJointDependenciesAsync(
  input: ResolveJointDependenciesInput,
  ports: ApmPackageVersionsPort,
): Promise<ApmJointResolution> {
  const names = [...new Set(input.declarations.map(({ packageName }) => packageName))].sort();
  const built = await Promise.all(names.map((name) => buildAsync(name, input, ports)));
  const results = built.filter((result) => result !== undefined);
  const conflicts = results.filter(isConflict);
  if (conflicts.length > 0) return { versions: new Map(), conflicts };
  return solveJointVersions(
    results.filter((result): result is ApmResolutionVariable => !isConflict(result)),
  );
}

/*** Read one package's published versions and restrict them by policy. */
async function buildAsync(
  name: string,
  input: ResolveJointDependenciesInput,
  ports: ApmPackageVersionsPort,
): Promise<ApmResolutionConflict | ApmResolutionVariable | undefined> {
  let published: ApmRegistryPackageVersions;
  try {
    published = await ports.readVersionsAsync(name);
  } catch (error) {
    return {
      code: 'missing-evidence',
      name,
      evidence: [error instanceof Error ? error.message : 'unknown registry failure'],
      reason: 'Published version evidence is unavailable.',
    };
  }
  return buildResolutionVariable({
    name,
    published,
    declarations: input.declarations.filter(({ packageName }) => packageName === name),
    environment: input.environment,
    policy: input.policy,
    excluded: input.excluded ?? new Set(),
    pinned: input.pinned?.has(name) === true,
  });
}

/*** Distinguish a failed variable from a usable one. */
function isConflict(
  result: ApmResolutionConflict | ApmResolutionVariable,
): result is ApmResolutionConflict {
  return 'code' in result;
}
