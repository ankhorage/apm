import type { ProjectInspection } from '@ankhorage/project-detector/types';

/***
 * Name the manifests a repository release can publish: the root package and the members of the
 * root workspace. Examples and fixtures outside that boundary are never published.
 */
export function listPublishedManifestPaths({
  workspaces,
}: Pick<ProjectInspection, 'workspaces'>): ReadonlySet<string> {
  return new Set([
    'package.json',
    ...workspaces
      .filter(({ rootPath }) => rootPath === '.')
      .flatMap(({ packagePaths }) =>
        packagePaths.map((packagePath) => `${packagePath}/package.json`),
      ),
  ]);
}
