import type { ApmCliCommand } from '../../types/cli.js';
import { runMaximizeCommandAsync } from '../utils/runMaximizeCommandAsync.js';

/*** Plan, apply and verify the maximal compatible dependency configuration in one step. */
export const maximize = {
  path: ['maximize'],
  capability: 'apm.maximize',
  summary: 'Install and verify the maximal compatible dependency configuration in one step.',
  executeAsync: (argv, context) =>
    runMaximizeCommandAsync(
      'apply',
      argv,
      context,
      'Usage: apm maximize [directory] [--json] [--no-latest-ankhorage] [--allow-owner-code]',
    ),
} satisfies ApmCliCommand;
