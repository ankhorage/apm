import type { ApmCliCommand } from '../../types/cli.js';
import { runMaximizeCommandAsync } from '../utils/runMaximizeCommandAsync.js';

/*** Report direct package health and the jointly feasible targets without changing the project. */
export const health = {
  path: ['health'],
  capability: 'apm.health',
  summary: 'Report direct package health and the maximal compatible targets without mutation.',
  executeAsync: (argv, context) =>
    runMaximizeCommandAsync(
      'plan',
      argv,
      context,
      'Usage: apm health [directory] [--json] [--no-latest-ankhorage]',
    ),
} satisfies ApmCliCommand;
