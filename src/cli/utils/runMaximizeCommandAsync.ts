import path from 'node:path';

import { maximizeProjectAsync } from '../../features/maximize/composition/maximizeProjectAsync.js';
import type { ApmCliContext } from '../../types/cli.js';
import type { ApmMaximizeInput, ApmMaximizeResult } from '../../types/maximize.js';

import { writeProjectCommandResult } from './writeProjectCommandResult.js';

/*** Map `[directory] [--json] [--no-latest-ankhorage]` flags to the shared maximal operation. */
export async function runMaximizeCommandAsync(
  mode: ApmMaximizeInput['mode'],
  argv: readonly string[],
  context: ApmCliContext,
  usage: string,
): Promise<number> {
  const flags = new Set([
    '--json',
    '--no-latest-ankhorage',
    ...(mode === 'apply' ? ['--allow-owner-code'] : []),
  ]);
  const positionals = argv.filter((argument) => !flags.has(argument));
  if (positionals.length > 1 || positionals.some((argument) => argument.startsWith('-'))) {
    throw new Error(usage);
  }
  const result = await maximizeProjectAsync({
    mode,
    rootPath: path.resolve(context.cwd, positionals[0] ?? '.'),
    latestAnkhorage: !argv.includes('--no-latest-ankhorage'),
    permissions: {
      ownerCode: argv.includes('--allow-owner-code'),
      lifecycleScripts: false,
      externalEffects: false,
    },
  });
  writeProjectCommandResult(
    context.writeStdout,
    argv.includes('--json'),
    result,
    summarize(mode, result),
  );
  if (result.status === 'failed') return 4;
  return result.status === 'blocked' ? 2 : 0;
}

/*** Render one line per non-current package and blocker for terminal readers. */
function summarize(mode: ApmMaximizeInput['mode'], result: ApmMaximizeResult): readonly string[] {
  return [
    `APM ${mode === 'apply' ? 'maximize' : 'health'}: ${result.status}`,
    `Root: ${result.rootPath}`,
    ...result.packages
      .filter(({ state }) => state !== 'current')
      .map(
        ({ name, state, installedVersion, targetVersion }) =>
          `${name}: ${state} ${installedVersion ?? '?'}${targetVersion === undefined ? '' : ` -> ${targetVersion}`}`,
      ),
    ...result.blockers.map(({ code, reason, evidence }) =>
      `${code}: ${reason} ${evidence.join('; ')}`.trimEnd(),
    ),
  ];
}
