import { planProjectAsync } from '../../features/plan/composition/planProjectAsync.js';
import type { ApmCliCommand } from '../../types/cli.js';
import { parseProjectCommandArguments } from '../utils/parseProjectCommandArguments.js';
import { writeProjectCommandResult } from '../utils/writeProjectCommandResult.js';

/*** Map plan flags to the shared project planning use case and render terminal output only here. */
export const plan = {
  path: ['plan'],
  capability: 'apm.plan',
  summary: 'Resolve a concrete reviewable update plan without mutating the project.',
  executeAsync: async (argv, context) => {
    const { json, rootPath, availability } = parseProjectCommandArguments(
      argv,
      context.cwd,
      'Usage: apm plan [directory] [--json] [--offline]',
    );

    const result = await planProjectAsync({ rootPath, availability });

    writeProjectCommandResult(context.writeStdout, json, result, [
      `APM plan: ${result.complete ? 'ready' : 'blocked'}`,
      `Root: ${result.rootPath}`,
      `Plan ID: ${result.id}`,
      `Targets: ${result.targets.length}`,
      `File changes: ${result.files.length}`,
      `Steps: ${result.steps.length}`,
      `Blockers: ${result.blockers.length}`,
    ]);

    return result.complete ? 0 : 2;
  },
} satisfies ApmCliCommand;
