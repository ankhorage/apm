import path from 'node:path';

import { pathExists } from '@ankhorage/utility/node/fs';

import type { ApmReconcileResult } from '../../../../types/maximize.js';
import type { ApmPlanResult } from '../../../../types/plan.js';
import { readUpdateManifestsAsync } from '../../../update/adapters/outbound/readUpdateManifestsAsync.js';
import { runUpdateCommandAsync } from '../../../update/adapters/outbound/runUpdateCommandAsync.js';
import { findDeclarationViolations } from '../../domain/findDeclarationViolations.js';

import { DEVTOOLS_SYNC, listReconcilersAsync } from './listReconcilersAsync.js';
import { snapshotProjectTreeAsync } from './snapshotProjectTreeAsync.js';

/***
 * Run the installed Devtools sync and Expo fix, then hold them to the reviewed resolution.
 *
 * A command which fails, removes, lowers or rejects a reviewed declaration gets every project file
 * of the verified installation restored.
 */
export async function reconcileProjectAsync(plan: ApmPlanResult): Promise<ApmReconcileResult> {
  const { rootPath, targets } = plan;
  const commands = await listReconcilersAsync(rootPath);
  if (commands.length === 0) return { state: 'skipped', evidence: [] };
  const manager = await selectManagerAsync(rootPath);
  const before = await readUpdateManifestsAsync(rootPath);
  const snapshot = await snapshotProjectTreeAsync(rootPath);
  const restoreAsync = async (evidence: readonly string[]): Promise<ApmReconcileResult> => {
    await snapshot.restoreAsync();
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
    return await restoreAsync([error instanceof Error ? error.message : String(error)]);
  } finally {
    await snapshot.disposeAsync();
  }
}

/*** Reinstall with the manager which owns the lockfile. */
async function selectManagerAsync(rootPath: string): Promise<'bun' | 'npm' | 'pnpm'> {
  if (await pathExists(path.join(rootPath, 'package-lock.json'))) return 'npm';
  return (await pathExists(path.join(rootPath, 'pnpm-lock.yaml'))) ? 'pnpm' : 'bun';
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
