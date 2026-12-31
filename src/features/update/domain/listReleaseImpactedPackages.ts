import type { ApmUpdateManifest } from '../../../types/update-repository.js';

/***
 * Name the publishable packages whose runtime, optional or peer declarations changed.
 *
 * Development-only and lockfile-only changes, and private applications, do not require a release.
 */
export function listReleaseImpactedPackages(
  before: readonly ApmUpdateManifest[],
  after: readonly ApmUpdateManifest[],
): readonly string[] {
  const previous = new Map(before.map((manifest) => [manifest.manifestPath, manifest]));
  return after
    .flatMap((manifest) => {
      const old = previous.get(manifest.manifestPath);
      if (manifest.isPrivate || manifest.name === undefined || old === undefined) return [];
      return publishedSurface(old) === publishedSurface(manifest) ? [] : [manifest.name];
    })
    .sort();
}

/*** Serialize the declarations consumers of a published package can observe. */
function publishedSurface({ declarations }: ApmUpdateManifest): string {
  return declarations
    .filter(({ kind }) => kind !== 'development')
    .map(({ kind, name, range }) => `${kind} ${name} ${range}`)
    .sort()
    .join('\n');
}
