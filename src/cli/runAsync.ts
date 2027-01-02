#!/usr/bin/env node
import type { ApmCliContext } from '../types/cli.js';

import { apply } from './commands/apply.js';
import { config } from './commands/config.js';
import { health } from './commands/health.js';
import { maximize } from './commands/maximize.js';
import { plan } from './commands/plan.js';
import { status } from './commands/status.js';
import { update } from './commands/update.js';
import { verify } from './commands/verify.js';
import { createProcessContext } from './utils/createProcessContext.js';

/***
 * Run standalone `apm status|plan|apply|verify|config|update|health|maximize` commands.
 *
 * Exit codes are 0 for success, 1 for invalid invocation/unhandled execution errors, 2 for
 * blocked/incomplete/unverified outcomes, 4 for a known failed apply, 5 for cancellation, and 6
 * when explicit recovery is required. `--json` requests stable machine-readable command output.
 * Apply starts from `--plan <plan.json>` or resumes with `--resume <operationId> [directory]`;
 * verify selects a durable operation with `--operation <operationId> [directory]`.
 * `apm config` interactively selects the managed GitHub repositories (GH_TOKEN or GITHUB_TOKEN) and
 * saves them to `~/.ankh/apm.config.json`.
 * `apm update 'ankhorage/*'` updates every existing Ankhorage dependency of those repositories and
 * `apm update <pkg_name>` one existing dependency: one grouped pull request per repository is merged
 * when green, conflict-free and without review findings, and releases are verified before consumers
 * proceed. Exit code 2 reports blocked repositories.
 * `apm health` reports the local project's direct package states and jointly feasible targets
 * without mutation. `apm maximize` installs and verifies that configuration in one step;
 * `--allow-owner-code` permits the installed Devtools sync and `expo install --fix`.
 * @readme
 */
export async function runAsync(argv: readonly string[], context: ApmCliContext): Promise<number> {
  try {
    const [command, ...args] = argv;
    if (command === '--help' || command === 'help' || command === undefined) {
      context.writeStdout(HELP_TEXT);
      return 0;
    }
    if (command === 'status') return await status.executeAsync(args, context);
    if (command === 'plan') return plan.executeAsync(args, context);
    if (command === 'apply') return apply.executeAsync(args, context);
    if (command === 'verify') return verify.executeAsync(args, context);
    if (command === 'config') return await config.executeAsync(args, context);
    if (command === 'update') return await update.executeAsync(args, context);
    if (command === 'health') return await health.executeAsync(args, context);
    if (command === 'maximize') return await maximize.executeAsync(args, context);
    throw new Error(`Unknown command: ${command}`);
  } catch (error) {
    context.writeStderr(`${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
}

const HELP_TEXT = `Usage:
  apm status [directory] [--json] [--offline]
  apm plan [directory] [--json] [--offline]
  apm apply (--plan <plan.json> | --resume <operationId> [directory]) [--json] [--allow-owner-code] [--allow-lifecycle-scripts] [--allow-external-effects]
  apm verify --operation <operationId> [directory] [--json]
  apm config
  apm update ('ankhorage/*' | <pkg_name>)
  apm health [directory] [--json] [--no-latest-ankhorage]
  apm maximize [directory] [--json] [--no-latest-ankhorage] [--allow-owner-code]

Exit codes:
  0 success
  1 invalid invocation or unhandled execution error
  2 blocked, incomplete, or unverified
  4 known apply failure
  5 apply cancelled
  6 explicit recovery required
`;

if (import.meta.main) {
  process.exitCode = await runAsync(process.argv.slice(2), createProcessContext());
}
