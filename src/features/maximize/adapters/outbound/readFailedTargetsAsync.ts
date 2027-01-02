import { readdir } from 'node:fs/promises';

import { isMissingPathError } from '@ankhorage/utility/node/fs';

import type { ApmApplyJournal } from '../../../../types/apply.js';
import type { ApmFailedTarget } from '../../../../types/maximize.js';
import { createNodeApplyJournalPort } from '../../../apply/adapters/outbound/createNodeApplyJournalPort.js';
import { applyStatePaths } from '../../../apply/utils/applyStatePaths.js';

/*** Read direct targets whose most recent recorded apply operation failed. */
export async function readFailedTargetsAsync(
  rootPath: string,
): Promise<readonly ApmFailedTarget[]> {
  const ids = await readOperationIdsAsync(applyStatePaths(rootPath).operationsRoot);
  const port = createNodeApplyJournalPort();
  const journals = await Promise.all(ids.map((id) => port.readAsync(rootPath, id)));
  const latest = journals
    .filter((journal): journal is ApmApplyJournal => journal !== undefined)
    .sort((left, right) => (left.updatedAt < right.updatedAt ? -1 : 1))
    .flatMap((journal) =>
      journal.plan.targets.filter(({ direct }) => direct).map((target) => ({ journal, target })),
    );
  const byPackage = new Map(
    latest.map((entry) => [`${entry.target.installRootId}\0${entry.target.name}`, entry]),
  );
  return [...byPackage.values()].flatMap(({ journal, target }) =>
    journal.status === 'failed'
      ? [
          {
            installRootId: target.installRootId,
            name: target.name,
            targetVersion: target.targetVersion,
            reason: journal.failure?.reason ?? 'The recorded apply operation failed.',
          },
        ]
      : [],
  );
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
