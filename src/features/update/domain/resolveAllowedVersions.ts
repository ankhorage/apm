import { major, minor, minVersion } from 'semver';

const STUDIO_PLATFORM_PACKAGES = new Set([
  '@types/node',
  '@types/react',
  'expo',
  'react',
  'react-dom',
  'react-native',
  'react-native-gesture-handler',
  'react-native-reanimated',
  'react-native-safe-area-context',
  'react-native-screens',
  'react-native-web',
  'react-native-worklets',
  'typescript',
]);

/***
 * Apply the canonical Renovate ownership rules to one external package.
 *
 * Returns the semver range of allowed versions, or undefined when another owner updates it.
 * Ankhorage packages are always unrestricted.
 *
 * @see https://github.com/ankhorage/renovate/blob/main/default.json
 */
export function resolveAllowedVersions(
  repository: string,
  packageName: string,
  versionRange: string,
): string | undefined {
  if (packageName.startsWith('@ankhorage/')) return '*';
  if (packageName === 'bun' || packageName === '@types/bun') return undefined;
  if (repository === 'ankhorage/studio' && isStudioPlatformPackage(packageName)) return undefined;
  if (packageName === 'typescript') return '<7.0.0';
  const current = minVersion(versionRange);
  if (current === null) return undefined;
  if (packageName === 'react-native') return `<${major(current)}.${minor(current) + 1}.0`;
  if (packageName === 'expo' || packageName.startsWith('expo-')) {
    return `<${major(current) + 1}.0.0`;
  }
  return '*';
}

/*** Recognize the Expo platform packages which the Studio owner rollout updates itself. */
function isStudioPlatformPackage(packageName: string): boolean {
  return (
    STUDIO_PLATFORM_PACKAGES.has(packageName) ||
    packageName.startsWith('@expo/') ||
    packageName.startsWith('expo-')
  );
}
