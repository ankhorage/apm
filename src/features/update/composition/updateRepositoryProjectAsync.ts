import { writeFile } from 'node:fs/promises';
import path from 'node:path';

import type {
  ApmUpdateRepositoryInput,
  ApmUpdateRepositoryResult,
} from '../../../types/update-repository.js';
import { createNpmPackageVersionsPort } from '../../resolution/adapters/outbound/createNpmPackageVersionsPort.js';
import { readUpdateManifestsAsync } from '../adapters/outbound/readUpdateManifestsAsync.js';
import { resolveFreshLockfileAsync } from '../adapters/outbound/resolveFreshLockfileAsync.js';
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
  const { rootPath, repository } = input;
  // A repository .npmrc must not interpolate the access token.
  const versions = createNpmPackageVersionsPort(rootPath, {
    env: { ...process.env, GH_TOKEN: undefined, GITHUB_TOKEN: undefined },
  });
  const bunAsync = (args: readonly string[]) => runUpdateCommandAsync('bun', args, rootPath);
  return updateRepositoryAsync(input, {
    listChangedFilesAsync: () => listChangedFilesAsync(rootPath),
    readManifestsAsync: () => readUpdateManifestsAsync(rootPath),
    resolveTargetsAsync: (candidates, manifests) =>
      resolveUpdateTargetsAsync({
        rootPath,
        repository,
        candidates,
        manifests,
        versions,
      }),
    resolveLockfileAsync: (candidates, targets, edits) =>
      resolveFreshLockfileAsync({ rootPath, candidates, targets, edits }),
    writeEditsAsync: (edits) => writeUpdateEditsAsync(rootPath, edits),
    writeLockfileAsync: async (content) => {
      await writeFile(path.join(rootPath, 'bun.lock'), content, 'utf8');
      await bunAsync(['install', '--frozen-lockfile', '--ignore-scripts']);
    },
    updateLockfileAsync: async (names) => {
      // An unnamed `bun update` would bypass the policy exclusions, so reconcile with install.
      await bunAsync(
        names.length === 0
          ? ['install', '--ignore-scripts']
          : ['update', '--ignore-scripts', ...names],
      );
    },
    synchronizeAsync: ({ toolchainChanged }) =>
      synchronizeAsync(repository, toolchainChanged, bunAsync),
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

/*** Run the managed synchronization of the repository's own Devtools release. */
async function synchronizeAsync(
  repository: string,
  toolchainChanged: boolean,
  bunAsync: (args: readonly string[]) => Promise<string>,
): Promise<void> {
  const sync =
    repository === DEVTOOLS_REPOSITORY
      ? ['src/cli/bin/repository.ts', 'sync', '.']
      : ['./node_modules/.bin/ankh', 'devtools', 'sync', '.'];
  await bunAsync(sync);
  // A newly installed Devtools release owns the managed files of the second pass.
  if (toolchainChanged) await bunAsync(sync);
}

/*** Name every changed and untracked file of the candidate checkout. */
async function listChangedFilesAsync(rootPath: string): Promise<readonly string[]> {
  const status = await runUpdateCommandAsync(
    'git',
    ['status', '--porcelain', '--untracked-files=all', '--no-renames'],
    rootPath,
  );
  return status
    .split('\n')
    .filter(Boolean)
    .map((line) => line.slice(3));
}
