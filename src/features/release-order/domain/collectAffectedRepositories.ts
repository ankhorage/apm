import { inc, validRange } from 'semver';

import type { ApmReleaseOrderInput, ApmReleasePackage } from '../../../types/release-order.js';
import type { ApmUpdateDeclaration } from '../../../types/update-repository.js';
import { parseDependencyDeclaration } from '../../update/domain/parseDependencyDeclaration.js';
import { rewriteDeclaredRange } from '../../update/domain/rewriteDeclaredRange.js';

interface AffectedDeclaration {
  readonly from: ApmReleasePackage;
  readonly kind: ApmUpdateDeclaration['kind'];
  readonly packageName: string;
}

/***
 * Find the pending internal declarations of every affected repository and their transitive closure.
 *
 * A declaration is pending when it is behind the published version, or when its target releases
 * another patch in this run. Only published declarations of public packages propagate a release.
 */
export function collectAffectedRepositories(
  input: ApmReleaseOrderInput,
  releasing: ReadonlySet<string> = new Set(),
): {
  readonly affected: ReadonlyMap<string, readonly AffectedDeclaration[]>;
  readonly releasing: ReadonlySet<string>;
} {
  const changes = input.changes ?? [];
  const known = new Set([...releasing, ...changes.flatMap(({ releases }) => releases)]);
  const pending = input.packages.flatMap((manifest) =>
    manifest.declarations.flatMap((declaration) =>
      toPendingDeclaration(input, manifest, declaration, known),
    ),
  );
  const seeds = input.upstream === undefined ? undefined : new Set(input.upstream);
  const selected = new Set([
    ...changes.map(({ repository }) => repository),
    ...pending
      .filter(
        ({ packageName }) =>
          seeds === undefined || seeds.has(packageName) || known.has(packageName),
      )
      .map(({ from }) => from.repository),
  ]);
  const affected = pending.filter(({ from }) => selected.has(from.repository));
  const next = new Set([
    ...known,
    ...affected.flatMap(({ kind, from }) =>
      kind !== 'development' && !from.isPrivate && from.name !== undefined ? [from.name] : [],
    ),
  ]);
  if (next.size > releasing.size) return collectAffectedRepositories(input, next);
  return {
    affected: new Map(
      [...selected]
        .sort()
        .map((repository) => [
          repository,
          affected.filter(({ from }) => from.repository === repository),
        ]),
    ),
    releasing,
  };
}

/*** Keep one internal declaration when this run has to change it. */
function toPendingDeclaration(
  { packages, publishedVersions }: ApmReleaseOrderInput,
  from: ApmReleasePackage,
  declaration: ApmUpdateDeclaration,
  releasing: ReadonlySet<string>,
): readonly AffectedDeclaration[] {
  const { packageName, versionRange } = parseDependencyDeclaration(declaration);
  const provider = packages.find((candidate) => candidate.name === packageName);
  const isInternal = provider !== undefined || packageName.startsWith('@ankhorage/');
  if (!isInternal || provider?.repository === from.repository) return [];
  if (validRange(versionRange) === null) return [];
  const pending = [{ kind: declaration.kind, packageName, from }];
  const published = new Map(Object.entries(publishedVersions)).get(packageName);
  if (published === undefined) return pending;
  const target = releasing.has(packageName) ? (inc(published, 'patch') ?? published) : published;
  const candidate = {
    ...declaration,
    manifestPath: from.manifestPath,
    packageName,
    versionRange,
    allowed: '*',
  };
  return rewriteDeclaredRange(candidate, target) === declaration.range ? [] : pending;
}
