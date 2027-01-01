import { isRecord } from '@ankhorage/utility/object';

import type {
  ApmCandidatePull,
  ApmPullCheck,
  ApmPullState,
} from '../../../../types/coordinate-updates.js';

import { requestGitHubAsync } from './requestGitHubAsync.js';

const REVIEW_QUERY = `query($owner: String!, $name: String!, $number: Int!, $cursor: String) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviewDecision
      reviewThreads(first: 100, after: $cursor) {
        nodes { isResolved }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
}`;

interface PullStateInput {
  readonly accessToken: string;
  readonly pull: ApmCandidatePull;
}

/*** Observe the pull request, its exact-head CI and its review findings. */
export async function readGitHubPullStateAsync(input: PullStateInput): Promise<ApmPullState> {
  const { accessToken, pull } = input;
  const getAsync = (path: string) => requestGitHubAsync({ accessToken, path });
  const base = `/repos/${pull.repository}`;
  const [value, checks, statuses, review] = await Promise.all([
    getAsync(`${base}/pulls/${pull.number}`),
    readChecksAsync(getAsync, `${base}/commits/${pull.headSha}/check-runs`),
    getAsync(`${base}/commits/${pull.headSha}/statuses?per_page=100`),
    readReviewAsync(input),
  ]);
  if (!isRecord(value) || !isRecord(value.head) || !isRecord(value.head.repo)) {
    throw new Error(`Pull request #${pull.number} is unavailable.`);
  }
  if (!Array.isArray(statuses)) throw new Error('GitHub commit statuses are unavailable.');
  return {
    merged: value.merged === true,
    open: value.state === 'open',
    draft: value.draft === true,
    sameRepository: value.head.repo.full_name === pull.repository,
    headSha: String(value.head.sha),
    ...(typeof value.mergeable === 'boolean' ? { mergeable: value.mergeable } : {}),
    checks,
    statuses: statuses
      .filter(isRecord)
      .map(({ context, state }) => ({ context: String(context), state: String(state) })),
    ...review,
  };
}

/*** Read every page of the latest check runs of one commit. */
async function readChecksAsync(
  getAsync: (path: string) => Promise<unknown>,
  path: string,
  page = 1,
): Promise<readonly ApmPullCheck[]> {
  const value = await getAsync(`${path}?filter=latest&per_page=100&page=${page}`);
  if (!isRecord(value) || !Array.isArray(value.check_runs)) {
    throw new Error('GitHub check runs are unavailable.');
  }
  const runs = value.check_runs.filter(isRecord).map((run) => ({
    id: Number(run.id),
    name: String(run.name),
    status: String(run.status),
    ...(typeof run.conclusion === 'string' ? { conclusion: run.conclusion } : {}),
    ...(isRecord(run.app) && typeof run.app.slug === 'string' ? { app: run.app.slug } : {}),
  }));
  return value.check_runs.length < 100
    ? runs
    : [...runs, ...(await readChecksAsync(getAsync, path, page + 1))];
}

/*** Read the review decision and whether any review thread is still unresolved. */
async function readReviewAsync(
  input: PullStateInput,
  cursor?: string,
): Promise<Pick<ApmPullState, 'changesRequested' | 'unresolvedThreads'>> {
  const { accessToken, pull } = input;
  const [owner, name] = pull.repository.split('/');
  const value = await requestGitHubAsync({
    accessToken,
    path: '/graphql',
    method: 'POST',
    body: { query: REVIEW_QUERY, variables: { owner, name, number: pull.number, cursor } },
  });
  const data = isRecord(value) && isRecord(value.data) ? value.data : undefined;
  const repository = data !== undefined && isRecord(data.repository) ? data.repository : undefined;
  const request = isRecord(repository?.pullRequest) ? repository.pullRequest : undefined;
  const threads = isRecord(request?.reviewThreads) ? request.reviewThreads : undefined;
  if (!Array.isArray(threads?.nodes) || !isRecord(threads.pageInfo)) {
    throw new Error('Pull request review state is unavailable.');
  }
  const review = {
    changesRequested: request?.reviewDecision === 'CHANGES_REQUESTED',
    unresolvedThreads: threads.nodes.some((node) => !isRecord(node) || node.isResolved !== true),
  };
  if (review.unresolvedThreads || threads.pageInfo.hasNextPage !== true) return review;
  return readReviewAsync(input, String(threads.pageInfo.endCursor));
}
