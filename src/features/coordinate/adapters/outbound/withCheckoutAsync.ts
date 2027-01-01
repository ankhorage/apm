import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { runGitAsync } from './runGitAsync.js';

/*** Lend one isolated shallow checkout of a repository's default branch and remove it afterwards. */
export async function withCheckoutAsync<Result>(
  repository: string,
  accessToken: string,
  useAsync: (rootPath: string) => Promise<Result>,
): Promise<Result> {
  const rootPath = await mkdtemp(path.join(tmpdir(), 'apm-update-'));
  try {
    const url = `https://github.com/${repository}.git`;
    await runGitAsync(['clone', '--depth', '1', url, '.'], rootPath, accessToken);
    return await useAsync(rootPath);
  } finally {
    await rm(rootPath, { recursive: true, force: true });
  }
}
