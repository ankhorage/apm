import { statusProjectAsync } from '../../features/status/composition/statusProjectAsync.js';
import type { ApmCliCommand } from '../../types/cli.js';
import { parseProjectCommandArguments } from '../utils/parseProjectCommandArguments.js';
import { writeProjectCommandResult } from '../utils/writeProjectCommandResult.js';

/*** Map status flags to the shared use case and keep terminal rendering outside domain evidence. */
export const status = {
  path: ['status'],
  capability: 'apm.status',
  summary: 'Inspect dependency, installation, projection, migration and availability evidence.',
  executeAsync: async (argv, context) => {
    const { json, rootPath, availability } = parseProjectCommandArguments(
      argv,
      context.cwd,
      'Usage: apm status [directory] [--json] [--offline]',
    );

    const result = await statusProjectAsync({ rootPath, availability });

    writeProjectCommandResult(context.writeStdout, json, result, [
      `APM status: ${result.currency}`,
      `Evidence: ${result.complete ? 'complete' : 'incomplete'}`,
      `Root: ${result.rootPath}`,
      `Install roots: ${result.installRoots.length}`,
      `Dependency instances: ${result.dependencies.length}`,
      `Findings: ${result.findings.length}`,
    ]);

    return result.complete ? 0 : 2;
  },
} satisfies ApmCliCommand;
