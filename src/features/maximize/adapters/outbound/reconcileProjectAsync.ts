import { writeFile } from 'node:fs/promises';
import path from 'node:path';

import { pathExists } from '@ankhorage/utility/node/fs';

import type { ApmReconcileResult } from '../../../../types/maximize.js';
import type { ApmPlanResult } from '../../../../types/plan.js';
import { readOptionalTextAsync } from '../../../plan/utils/readOptionalTextAsync.js';
import { readUpdateManifestsAsync } from '../../../update/adapters/outbound/readUpdateManifestsAsync.js';
import { runUpdateCommandAsync } from '../../../update/adapters/outbound/runUpdateCommandAsync.js';
import { findDeclarationViolations } from '../../domain/findDeclarationViolations.js';

import { DEVTOOLS_SYNC, listReconcilersAsync } from './listReconcilersAsync.js';

/***
 * Run the installed Devtools sync and Expo fix, then hold them to the reviewed resolution.
 *
 * A command which fails, removes, lowers or rejects a reviewed declaration gets the manifests and
 * lockfile of the verified installation restored.
 */
export async function reconcileProjectAsync(plan: ApmPlanResult): Promise<ApmReconcileResult> {
  const { rootPath, targets } = plan;
  const commands = await listReconcilersAsync(rootPath);
  if (commands.length === 0) return { state: 'skipped', evidence: [] };
  const manager = (await pathExists(path.join(rootPath, 'package-lock.json'))) ? 'npm' : 'bun';
  const before = await readUpdateManifestsAsync(rootPath);
  const snapshot = await Promise.all(
    [...before.map(({ manifestPath }) => manifestPath), 'bun.lock', 'package-lock.json'].map(
      async (file) => {
        const filePath = path.join(rootPath, file);
        return { filePath, content: await readOptionalTextAsync(filePath) };
      },
    ),
  );
  const restoreAsync = async (evidence: readonly string[]): Promise<ApmReconcileResult> => {
    await Promise.all(
      snapshot.map(async ({ filePath, content }) => {
        if (content !== undefined) await writeFile(filePath, content, 'utf8');
      }),
    );
    await runUpdateCommandAsync(manager, ['install', '--ignore-scripts'], rootPath);
    return { state: 'failed', evidence };
  };
  try {
    await runCommandsAsync(commandRuns(commands, plan), rootPath);
    await runUpdateCommandAsync(manager, ['install', '--ignore-scripts'], rootPath);
    const violations = findDeclarationViolations(
      before,
      await readUpdateManifestsAsync(rootPath),
      targets,
    );
    return violations.length > 0
      ? await restoreAsync(violations)
      : { state: 'completed', evidence: commands };
  } catch (error) {
    return restoreAsync([error instanceof Error ? error.message : String(error)]);
  }
}

/*** Give a newly installed Devtools release its own second synchronization pass. */
function commandRuns(commands: readonly string[], { targets }: ApmPlanResult): readonly string[] {
  const isToolchainChanged = targets.some(({ name }) => name === '@ankhorage/devtools');
  return commands.flatMap((command) =>
    command === DEVTOOLS_SYNC && isToolchainChanged ? [command, command] : [command],
  );
}

/*** Run owner commands in order without a shell. */
async function runCommandsAsync(commands: readonly string[], rootPath: string): Promise<void> {
  const [command, ...remaining] = commands;
  if (command === undefined) return;
  const [executable = '', ...args] = command.split(' ');
  await runUpdateCommandAsync(executable, args, rootPath);
  await runCommandsAsync(remaining, rootPath);
}
