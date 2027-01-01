import { updateConfiguredRepositoriesAsync } from '../../features/coordinate/composition/updateConfiguredRepositoriesAsync.js';
import type { ApmCliCommand } from '../../types/cli.js';
import { readGitHubToken } from '../utils/readGitHubToken.js';
import { writeUpdateResult } from '../utils/writeUpdateResult.js';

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
    const result = await updateConfiguredRepositoriesAsync({
      accessToken,
      selector:
        target === 'ankhorage/*' ? { kind: 'ankhorage' } : { kind: 'package', name: target },
    });

    return writeUpdateResult(result, context);
  },
} satisfies ApmCliCommand;
