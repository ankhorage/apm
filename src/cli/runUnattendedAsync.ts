import { updateConfiguredRepositoriesAsync } from '../features/coordinate/composition/updateConfiguredRepositoriesAsync.js';
import { selectTriggerUpdates } from '../features/coordinate/domain/selectTriggerUpdates.js';
import type { ApmCliContext } from '../types/cli.js';

import { readGitHubToken } from './utils/readGitHubToken.js';
import { writeUpdateResult } from './utils/writeUpdateResult.js';

/***
 * Run the coordinator for the GitHub Actions trigger of the current job.
 *
 * This is the hosted counterpart of `apm update`: same coordinator, same report, with the
 * version-controlled configuration file given as its only argument.
 */
export async function runUnattendedAsync(
  argv: readonly string[],
  context: ApmCliContext,
  updateAsync: typeof updateConfiguredRepositoriesAsync = updateConfiguredRepositoriesAsync,
): Promise<number> {
  try {
    const [configPath, ...rest] = argv;
    if (configPath === undefined || rest.length > 0) {
      throw new Error('Usage: runUnattendedAsync <apm.config.json>');
    }
    const selectors = selectTriggerUpdates((context.env ?? process.env).GITHUB_EVENT_NAME ?? '');
    const accessToken = readGitHubToken('update', context);
    // The runs share repositories and branches, so they must not overlap.
    return await selectors.reduce<Promise<number>>(async (previous, selector) => {
      const exitCode = await previous;
      const result = await updateAsync({ accessToken, selector, configPath });
      return Math.max(exitCode, writeUpdateResult(result, context));
    }, Promise.resolve(0));
  } catch (error) {
    context.writeStderr(`${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
}

if (import.meta.main) {
  process.exitCode = await runUnattendedAsync(process.argv.slice(2), {
    cwd: process.cwd(),
    writeStdout: (text) => {
      process.stdout.write(text);
    },
    writeStderr: (text) => {
      process.stderr.write(text);
    },
  });
}
