import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { ApmConfig } from '../../../../types/apm-config.js';

/*** Persist the APM configuration atomically so an interrupted write keeps the previous file. */
export async function writeApmConfigAsync(config: ApmConfig, filePath: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.${process.pid}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
  await rename(temporaryPath, filePath);
}
