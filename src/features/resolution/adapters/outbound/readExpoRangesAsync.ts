import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { isMissingPathError } from '@ankhorage/utility/node/fs';
import { isRecord } from '@ankhorage/utility/object';

/***
 * Read the SDK compatibility ranges shipped by the installed `expo` package.
 *
 * This is the data `expo install --fix` applies, read without executing project code.
 */
export async function readExpoRangesAsync(
  installRootPath: string,
): Promise<Readonly<Record<string, string>> | undefined> {
  try {
    const parsed: unknown = JSON.parse(
      await readFile(
        path.join(installRootPath, 'node_modules', 'expo', 'bundledNativeModules.json'),
        'utf8',
      ),
    );
    if (!isRecord(parsed)) return undefined;
    return Object.fromEntries(
      Object.entries(parsed).flatMap(([name, range]) =>
        typeof range === 'string' ? [[name, range]] : [],
      ),
    );
  } catch (error) {
    if (isMissingPathError(error) || error instanceof SyntaxError) return undefined;
    throw error;
  }
}
