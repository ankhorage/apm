import { readdir } from 'node:fs/promises';
import path from 'node:path';

import { isMissingPathError } from '@ankhorage/utility/node/fs';
import { isRecord } from '@ankhorage/utility/object';

import type { ApmApplyJournal } from '../../../../types/apply.js';
import type { ApmFailedTarget } from '../../../../types/maximize.js';
import { createNodeApplyJournalPort } from '../../../apply/adapters/outbound/createNodeApplyJournalPort.js';
import { applyStatePaths } from '../../../apply/utils/applyStatePaths.js';
import { readOptionalTextAsync } from '../../../plan/utils/readOptionalTextAsync.js';

import { FAILURE_FILE } from './recordFailureAsync.js';

/*** Read direct targets whose most recent recorded apply operation failed. */
export async function readFailedTargetsAsync(
  rootPath: string,
): Promise<readonly ApmFailedTarget[]> {
  const ids = await readOperationIdsAsync(applyStatePaths(rootPath).operationsRoot);
  const port = createNodeApplyJournalPort();
  const operations = await Promise.all(
    ids.map(async (id) => {
      const journal = await port.readAsync(rootPath, id);
      return journal === undefined
        ? undefined
        : { journal, reason: await readFailureAsync(rootPath, journal) };
    }),
  );
  const latest = operations
    .filter((operation) => operation !== undefined)
    .sort((left, right) => (left.journal.updatedAt < right.journal.updatedAt ? -1 : 1))
    .flatMap(({ journal, reason }) =>
      journal.plan.targets.filter(({ direct }) => direct).map((target) => ({ reason, target })),
    );
  const byPackage = new Map(
    latest.map((entry) => [`${entry.target.installRootId}\0${entry.target.name}`, entry]),
  );
  return [...byPackage.values()].flatMap(({ reason, target }) =>
    reason === undefined
      ? []
      : [
          {
            installRootId: target.installRootId,
            name: target.name,
            targetVersion: target.targetVersion,
            reason,
          },
        ],
  );
}

/*** Read why one operation did not succeed, from its journal or its post-apply record. */
async function readFailureAsync(
  rootPath: string,
  { operationId, status, failure }: ApmApplyJournal,
): Promise<string | undefined> {
  if (status === 'failed' || status === 'recovery-required') {
    return failure?.reason ?? 'The recorded apply operation failed.';
  }
  const { operationRoot } = applyStatePaths(rootPath, operationId);
  const content = await readOptionalTextAsync(path.join(operationRoot, FAILURE_FILE));
  if (content === undefined) return undefined;
  const parsed: unknown = JSON.parse(content);
  return isRecord(parsed) && typeof parsed.reason === 'string' ? parsed.reason : undefined;
}

/*** List durable operation identities; a project without operations has none. */
async function readOperationIdsAsync(operationsRoot: string): Promise<readonly string[]> {
  try {
    return await readdir(operationsRoot);
  } catch (error) {
    if (isMissingPathError(error)) return [];
    throw error;
  }
}
