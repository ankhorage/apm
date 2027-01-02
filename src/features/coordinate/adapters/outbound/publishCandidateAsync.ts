import { createHash } from 'node:crypto';

import { isRecord } from '@ankhorage/utility/object';

import type {
  ApmCandidatePull,
  ApmCoordinatedRepository,
} from '../../../../types/coordinate-updates.js';
import type { ApmUpdateSelector } from '../../../../types/update-repository.js';
import { runUpdateCommandAsync } from '../../../update/adapters/outbound/runUpdateCommandAsync.js';
import { updateRepositoryProjectAsync } from '../../../update/composition/updateRepositoryProjectAsync.js';

import { requestGitHubAsync } from './requestGitHubAsync.js';
import { runGitAsync } from './runGitAsync.js';
import { withCheckoutAsync } from './withCheckoutAsync.js';

const BRANCH = 'apm/update';
const TITLE = 'chore(deps): update dependencies';
const TRAILER = 'Apm-Candidate: ';

interface PublishInput {
  readonly accessToken: string;
  readonly propagated: readonly string[];
  readonly selector: ApmUpdateSelector;
  readonly state: ApmCoordinatedRepository;
}

/***
 * Keep exactly one grouped dependency pull request per repository.
 *
 * An unchanged candidate is reused, an outdated one is replaced, and a branch holding commits APM
 * did not create is never overwritten.
 */
export async function publishCandidateAsync(input: PublishInput): Promise<ApmCandidatePull> {
  const { accessToken, state } = input;
  const { repository, revision, edits, lockfileDigest } = state;
  const fingerprint = createHash('sha256')
    .update(JSON.stringify([revision, edits, lockfileDigest]))
    .digest('hex');
  const tip = await readBranchTipAsync(accessToken, repository);
  if (tip !== undefined && !tip.message.includes(TRAILER)) {
    throw new Error(`Branch ${BRANCH} holds commits APM did not create.`);
  }
  const headSha = tip?.message.includes(`${TRAILER}${fingerprint}`)
    ? tip.sha
    : await pushCandidateAsync(input, fingerprint, tip?.sha);
  return { repository, headSha, number: await ensurePullAsync(accessToken, state) };
}

/*** Read the head commit of the candidate branch when it exists. */
async function readBranchTipAsync(
  accessToken: string,
  repository: string,
): Promise<undefined | { readonly message: string; readonly sha: string }> {
  const ref = await requestGitHubAsync({
    accessToken,
    path: `/repos/${repository}/git/ref/heads/${BRANCH}`,
  });
  if (ref === undefined) return undefined;
  const sha = isRecord(ref) && isRecord(ref.object) ? ref.object.sha : undefined;
  const commit = await requestGitHubAsync({
    accessToken,
    path: `/repos/${repository}/git/commits/${String(sha)}`,
  });
  if (typeof sha !== 'string' || !isRecord(commit) || typeof commit.message !== 'string') {
    throw new Error(`Branch ${BRANCH} of ${repository} is unavailable.`);
  }
  return { sha, message: commit.message };
}

/*** Build the candidate in a fresh installed checkout and push it over the expected branch head. */
function pushCandidateAsync(
  { accessToken, state, selector, propagated }: PublishInput,
  fingerprint: string,
  expectedSha: string | undefined,
): Promise<string> {
  const { repository, revision } = state;
  return withCheckoutAsync(repository, accessToken, async (rootPath) => {
    const gitAsync = (args: readonly string[]) => runGitAsync(args, rootPath, accessToken);
    if ((await gitAsync(['rev-parse', 'HEAD'])).trim() !== revision) {
      throw new Error('The default branch moved while the candidate was prepared.');
    }
    await runUpdateCommandAsync(
      'bun',
      ['install', '--frozen-lockfile', '--ignore-scripts'],
      rootPath,
    );
    const result = await updateRepositoryProjectAsync({
      repository,
      rootPath,
      selector,
      propagated,
    });
    if (result.changedFiles.length === 0) throw new Error('The update produced no change.');
    const author = await readViewerAsync(accessToken);
    await gitAsync(['add', '--all', '--', ...result.changedFiles]);
    await gitAsync([
      '-c',
      `user.name=${author}`,
      '-c',
      `user.email=${author}@users.noreply.github.com`,
      'commit',
      '--message',
      TITLE,
      '--message',
      `${TRAILER}${fingerprint}`,
    ]);
    await gitAsync([
      'push',
      `--force-with-lease=refs/heads/${BRANCH}:${expectedSha ?? ''}`,
      `https://github.com/${repository}.git`,
      `HEAD:refs/heads/${BRANCH}`,
    ]);
    return (await gitAsync(['rev-parse', 'HEAD'])).trim();
  });
}

/*** Name the authenticated actor which authors the candidate commit. */
async function readViewerAsync(accessToken: string): Promise<string> {
  const value = await requestGitHubAsync({
    accessToken,
    path: '/graphql',
    method: 'POST',
    body: { query: '{ viewer { login } }' },
  });
  const data = isRecord(value) && isRecord(value.data) ? value.data : undefined;
  const viewer = isRecord(data?.viewer) ? data.viewer : undefined;
  if (typeof viewer?.login !== 'string') throw new Error('GitHub did not identify the token.');
  return viewer.login;
}

/*** Reuse the open pull request of the candidate branch or open it. */
async function ensurePullAsync(
  accessToken: string,
  { repository, edits, lockfileDigest }: ApmCoordinatedRepository,
): Promise<number> {
  const [owner] = repository.split('/');
  const path = `/repos/${repository}/pulls`;
  const open = await requestGitHubAsync({
    accessToken,
    path: `${path}?state=open&head=${owner ?? ''}:${BRANCH}`,
  });
  const existing: unknown = Array.isArray(open) ? open.at(0) : undefined;
  if (isRecord(existing) && typeof existing.number === 'number') return existing.number;

  const repositoryValue = await requestGitHubAsync({ accessToken, path: `/repos/${repository}` });
  const created = await requestGitHubAsync({
    accessToken,
    path,
    method: 'POST',
    body: {
      title: TITLE,
      head: BRANCH,
      base: isRecord(repositoryValue) ? repositoryValue.default_branch : undefined,
      body: [
        ...edits.map(
          ({ name, range, targetRange }) => `- \`${name}\`: \`${range}\` → \`${targetRange}\``,
        ),
        ...(lockfileDigest === undefined ? [] : ['- Resolved `bun.lock` anew.']),
      ].join('\n'),
    },
  });
  if (!isRecord(created) || typeof created.number !== 'number') {
    throw new Error(`GitHub did not open the pull request of ${repository}.`);
  }
  return created.number;
}
