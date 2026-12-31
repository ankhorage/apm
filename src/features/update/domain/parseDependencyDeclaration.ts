import type { ApmUpdateDeclaration } from '../../../types/update-repository.js';

const ALIAS = /^npm:((?:@[^/@]+\/)?[^@]+)@(.+)$/u;

/*** Separate an npm alias into its registry package and version range. */
export function parseDependencyDeclaration({ name, range }: ApmUpdateDeclaration): {
  readonly packageName: string;
  readonly versionRange: string;
} {
  const [, packageName, versionRange] = ALIAS.exec(range) ?? [];
  return packageName === undefined || versionRange === undefined
    ? { packageName: name, versionRange: range }
    : { packageName, versionRange };
}
