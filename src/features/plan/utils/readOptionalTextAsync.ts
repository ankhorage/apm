import { readFile } from 'node:fs/promises';

import { isRecord } from '@ankhorage/utility/object';

/*** Read UTF-8 text while treating only ENOENT as intentionally absent input evidence. */
export async function readOptionalTextAsync(filePath: string): Promise<string | undefined> {
  try {
    return await readFile(filePath, 'utf8');
  } catch (error) {
    if (isRecord(error) && error.code === 'ENOENT') return undefined;
    throw error;
  }
}
