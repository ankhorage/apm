import { configureProjectAsync } from '../../features/config/composition/configureProjectAsync.js';
import { apmConfigPath } from '../../features/config/utils/apmConfigPath.js';
import type { ApmCliCommand } from '../../types/cli.js';

/*** Interactively choose the automatically managed GitHub repositories. */
export const config = {
  path: ['config'],
  capability: 'apm.config',
  summary: 'Select the GitHub repositories managed automatically by APM.',
  executeAsync: async (argv, context) => {
    if (argv.length > 0) throw new Error('Usage: apm config');
    const env = context.env ?? process.env;
    const accessToken = [env.GH_TOKEN, env.GITHUB_TOKEN]
      .map((token) => token?.trim())
      .find(Boolean);
    if (accessToken === undefined) {
      throw new Error(
        'apm config needs an authenticated GitHub token in GH_TOKEN or GITHUB_TOKEN.',
      );
    }
    if (!process.stdin.isTTY) throw new Error('apm config needs an interactive terminal.');

    const configPath = apmConfigPath();
    const result = await configureProjectAsync({
      authentication: { kind: 'user', accessToken },
      configPath,
    });

    if (result.status === 'cancelled') {
      context.writeStdout('APM config: cancelled, nothing saved.\n');
      return 5;
    }
    context.writeStdout(
      result.status === 'empty'
        ? `APM config: ${result.owner} has no accessible repositories, nothing saved.\n`
        : `APM config: saved ${result.config.repositories.length} repositories to ${configPath}\n`,
    );
    return 0;
  },
} satisfies ApmCliCommand;
