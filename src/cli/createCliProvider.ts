import type { AnkhRuntimeCommandProvider } from '@ankhorage/ankh';
import type { Capability } from '@ankhorage/contracts/capability';

import { CAPABILITIES } from '../capabilities/index.js';

import { apply } from './commands/apply.js';
import { config } from './commands/config.js';
import { health } from './commands/health.js';
import { maximize } from './commands/maximize.js';
import { plan } from './commands/plan.js';
import { status } from './commands/status.js';
import { update } from './commands/update.js';
import { verify } from './commands/verify.js';
import { runAsync } from './runAsync.js';

/*** Create the thin Ankh command provider over the same standalone APM command adapter. */
export function createCliProvider(version: string): AnkhRuntimeCommandProvider {
  const commands = [status, plan, apply, verify, config, update, health, maximize] as const;

  return {
    id: '@ankhorage/apm',
    category: 'apm',
    version,
    capabilities: CAPABILITIES,
    commands: commands.map((command) => ({
      path: command.path,
      capability: command.capability satisfies Capability['id'],
      summary: command.summary,
    })),
    handlers: commands.map((command) => ({
      path: command.path,
      handler: async (request) => ({
        exitCode: await runAsync([command.path[0], ...request.argv], request.context),
      }),
    })),
  };
}
