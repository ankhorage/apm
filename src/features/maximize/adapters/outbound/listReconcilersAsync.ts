import { readUpdateManifestsAsync } from '../../../update/adapters/outbound/readUpdateManifestsAsync.js';

export const DEVTOOLS_SYNC = './node_modules/.bin/ankh devtools sync .';
const EXPO_FIX = './node_modules/.bin/expo install --fix';

/*** Name the installed owner commands which a project's declarations require after an update. */
export async function listReconcilersAsync(rootPath: string): Promise<readonly string[]> {
  const manifests = await readUpdateManifestsAsync(rootPath);
  const declared = new Set(
    manifests
      .filter(({ manifestPath }) => manifestPath === 'package.json')
      .flatMap(({ declarations }) => declarations.map(({ name }) => name)),
  );
  return [
    ...(declared.has('@ankhorage/devtools') ? [DEVTOOLS_SYNC] : []),
    ...(declared.has('expo') ? [EXPO_FIX] : []),
  ];
}
