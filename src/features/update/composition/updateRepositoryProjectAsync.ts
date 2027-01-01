import type {
  ApmUpdateRepositoryInput,
  ApmUpdateRepositoryResult,
} from '../../../types/update-repository.js';
import { createNpmRegistryAvailabilityPort } from '../../status/adapters/outbound/createNpmRegistryAvailabilityPort.js';
import { readUpdateManifestsAsync } from '../adapters/outbound/readUpdateManifestsAsync.js';
import { resolveUpdateTargetsAsync } from '../adapters/outbound/resolveUpdateTargetsAsync.js';
import { runUpdateCommandAsync } from '../adapters/outbound/runUpdateCommandAsync.js';
import { writeUpdateEditsAsync } from '../adapters/outbound/writeUpdateEditsAsync.js';
import { updateRepositoryAsync } from '../application/updateRepositoryAsync.js';

const DEVTOOLS_REPOSITORY = 'ankhorage/devtools';

/***
 * Update one Bun repository checkout with its own released toolchain.
 *
 * The checkout must be clean, installed and disposable: a failure leaves a partial candidate that
 * the caller discards.
 */
export function updateRepositoryProjectAsync(
  input: ApmUpdateRepositoryInput,
): Promise<ApmUpdateRepositoryResult> {
  const { rootPath } = input;
  // A repository's own .npmrc must not be able to interpolate the repository access token.
  const registry = createNpmRegistryAvailabilityPort({
    env: { ...process.env, GH_TOKEN: undefined, GITHUB_TOKEN: undefined },
  });
  const bunAsync = (args: readonly string[]) => runUpdateCommandAsync('bun', args, rootPath);

  return updateRepositoryAsync(input, {
    listChangedFilesAsync: async () => {
      const status = await runUpdateCommandAsync(
        'git',
        ['status', '--porcelain', '--untracked-files=all', '--no-renames'],
        rootPath,
      );
      return status
        .split('\n')
        .filter(Boolean)
        .map((line) => line.slice(3));
    },
    readManifestsAsync: () => readUpdateManifestsAsync(rootPath),
    resolveTargetsAsync: (candidates) => resolveUpdateTargetsAsync(rootPath, registry, candidates),
    writeEditsAsync: (edits) => writeUpdateEditsAsync(rootPath, edits),
    updateLockfileAsync: async (names) => {
      // An unnamed `bun update` would bypass the policy exclusions, so reconcile with install.
      await bunAsync(
        names.length === 0
          ? ['install', '--ignore-scripts']
          : ['update', '--ignore-scripts', ...names],
      );
    },
    synchronizeAsync: async ({ toolchainChanged }) => {
      const sync =
        input.repository === DEVTOOLS_REPOSITORY
          ? ['src/cli/bin/repository.ts', 'sync', '.']
          : ['./node_modules/.bin/ankh', 'devtools', 'sync', '.'];
      await bunAsync(sync);
      // A newly installed Devtools release owns the managed files of the second pass.
      if (toolchainChanged) await bunAsync(sync);
    },
    createChangesetAsync: async (packageNames, summary) => {
      await bunAsync([
        './node_modules/.bin/changeset',
        'add',
        '--patch',
        packageNames.join(','),
        '--message',
        summary,
      ]);
    },
  });
}
