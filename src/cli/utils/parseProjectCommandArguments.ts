import path from 'node:path';

import type { ApmStatusAvailabilityMode } from '../../types/status.js';

interface ParsedProjectCommandArguments {
  readonly availability: ApmStatusAvailabilityMode;
  readonly json: boolean;
  readonly rootPath: string;
}

/*** Parse the shared `[directory] [--json] [--offline]` shape of read-only project commands. */
export function parseProjectCommandArguments(
  argv: readonly string[],
  cwd: string,
  usage: string,
): ParsedProjectCommandArguments {
  const json = argv.includes('--json');
  const offline = argv.includes('--offline');
  const positionals = argv.filter((argument) => argument !== '--json' && argument !== '--offline');
  const invalidFlag = positionals.find((argument) => argument.startsWith('-'));
  if (positionals.length > 1 || invalidFlag !== undefined) {
    throw new Error(usage);
  }

  return {
    json,
    rootPath: path.resolve(cwd, positionals[0] ?? '.'),
    availability: offline ? 'offline' : 'refresh',
  };
}
