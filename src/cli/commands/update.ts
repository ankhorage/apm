import { readApmConfigAsync } from '../../features/config/adapters/outbound/readApmConfigAsync.js';
import { coordinateUpdatesProjectAsync } from '../../features/coordinate/composition/coordinateUpdatesProjectAsync.js';
import type { ApmCliCommand } from '../../types/cli.js';
import { readGitHubToken } from '../utils/readGitHubToken.js';

const USAGE = "Usage: apm update ('ankhorage/*' | <pkg_name>)";

/*** Update existing dependencies across the configured repositories until they are current. */
export const update = {
  path: ['update'],
  capability: 'apm.update',
  summary: 'Update dependencies across the managed repositories and verify their releases.',
  executeAsync: async (argv, context) => {
    const [target, ...rest] = argv;
    if (target === undefined || rest.length > 0 || target.startsWith('-')) throw new Error(USAGE);
    const accessToken = readGitHubToken('update', context);
    const { repositories } = await readApmConfigAsync();
    if (repositories.length === 0) {
      throw new Error('No repositories are configured. Run apm config first.');
    }

    const result = await coordinateUpdatesProjectAsync({
      accessToken,
      repositories,
      selector:
        target === 'ankhorage/*' ? { kind: 'ankhorage' } : { kind: 'package', name: target },
    });

    for (const { repository, pullRequest, releases } of result.completed) {
      const pull = pullRequest === undefined ? '' : ` merged #${pullRequest}`;
      const released = releases.length === 0 ? '' : ` published ${releases.join(', ')}`;
      context.writeStdout(`${repository}:${pull}${released}\n`);
    }
    for (const { repository, reason } of result.blocked) {
      context.writeStdout(`${repository}: blocked, ${reason}\n`);
    }
    context.writeStdout(
      result.blocked.length === 0
        ? 'APM update: all selected repositories are current.\n'
        : `APM update: ${result.blocked.length} repositories are blocked.\n`,
    );
    return result.blocked.length === 0 ? 0 : 2;
  },
} satisfies ApmCliCommand;
