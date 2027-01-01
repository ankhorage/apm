import { isRecord } from '@ankhorage/utility/object';

interface GitHubRequest {
  readonly accessToken: string;
  readonly path: string;
  readonly body?: unknown;
  readonly method?: 'DELETE' | 'GET' | 'POST' | 'PUT';
}

/*** Call one GitHub API endpoint; a missing resource is undefined, every other refusal throws. */
export async function requestGitHubAsync({
  accessToken,
  path,
  method = 'GET',
  body,
}: GitHubRequest): Promise<unknown> {
  const response = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${accessToken}`,
      'x-github-api-version': '2022-11-28',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status === 404 && method === 'GET') return undefined;
  const text = await response.text();
  const value: unknown = text === '' ? undefined : JSON.parse(text);
  if (!response.ok) {
    const message = isRecord(value) && typeof value.message === 'string' ? value.message : '';
    throw new Error(`GitHub ${method} ${path} failed (${response.status}): ${message}`);
  }
  return value;
}
