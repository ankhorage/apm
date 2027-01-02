import path from 'node:path';

import { writeJsonFileAtomic } from '@ankhorage/utility/node/fs';

import { applyStatePaths } from '../../../apply/utils/applyStatePaths.js';

export const FAILURE_FILE = 'failure.json';

/*** Store a post-apply failure beside the journal of the operation which caused it. */
export async function recordFailureAsync({
  rootPath,
  operationId,
  reason,
}: {
  readonly operationId: string;
  readonly reason: string;
  readonly rootPath: string;
}): Promise<void> {
  const { operationRoot } = applyStatePaths(rootPath, operationId);
  await writeJsonFileAtomic(path.join(operationRoot, FAILURE_FILE), { reason });
}
