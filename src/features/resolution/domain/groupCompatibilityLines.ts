import type { ApmResolutionDeclaration } from '../../../types/resolution.js';
import { resolveAllowedVersions } from '../../update/domain/resolveAllowedVersions.js';

export interface CompatibilityLine {
  readonly declarations: readonly ApmResolutionDeclaration[];
  readonly packageName: string;
  readonly line?: string;
}

/***
 * Give every owner compatibility line of one package its own version.
 *
 * Workspaces on different Expo majors or React Native minors keep moving within their own line
 * instead of being forced onto one version.
 */
export function groupCompatibilityLines(
  declarations: readonly ApmResolutionDeclaration[],
  repository: string,
): readonly CompatibilityLine[] {
  const names = [...new Set(declarations.map(({ packageName }) => packageName))].sort();
  return names.flatMap((packageName) => {
    const own = declarations.filter((item) => item.packageName === packageName);
    const lineOf = ({ versionRange }: ApmResolutionDeclaration) =>
      resolveAllowedVersions(repository, packageName, versionRange) ?? 'owner-managed';
    const lines = [...new Set(own.map(lineOf))];
    return lines.length === 1
      ? [{ packageName, declarations: own }]
      : lines.map((line) => ({
          packageName,
          line,
          declarations: own.filter((item) => lineOf(item) === line),
        }));
  });
}
