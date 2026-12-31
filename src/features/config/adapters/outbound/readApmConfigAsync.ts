import { readFile } from 'node:fs/promises';

import { isMissingPathError } from '@ankhorage/utility/node/fs';

import type { ApmConfig } from '../../../../types/apm-config.js';
import { parseApmConfig } from '../../domain/parseApmConfig.js';
import { apmConfigPath } from '../../utils/apmConfigPath.js';

/*** Read the persisted APM configuration; a missing file is an empty selection. */
export async function readApmConfigAsync(filePath: string = apmConfigPath()): Promise<ApmConfig> {
  try {
    return parseApmConfig(await readFile(filePath, 'utf8'));
  } catch (error) {
    if (isMissingPathError(error)) return { repositories: [] };
    throw error;
  }
}
