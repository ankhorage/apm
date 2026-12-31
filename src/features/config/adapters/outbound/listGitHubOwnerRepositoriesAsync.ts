import {
  discoverGitHubAuthenticatedUserRepositoriesAsync,
  discoverGitHubRepositoriesAsync,
  type GitHubRepositoryUserAuthentication,
} from '@ankhorage/repository/github';

import type { ApmOwnerRepositories } from '../../../../types/apm-config.js';

/***
 * List the repositories of one owner that the authenticated user can access.
 *
 * GitHub's user listing omits private repositories, so user owners are completed from the
 * authenticated inventory.
 */
export async function listGitHubOwnerRepositoriesAsync(
  source: string,
  authentication: GitHubRepositoryUserAuthentication,
): Promise<ApmOwnerRepositories> {
  const listed = await discoverGitHubRepositoriesAsync({ source, authentication });
  const { login, type } = listed.owner;
  const accessible =
    type === 'user'
      ? (await discoverGitHubAuthenticatedUserRepositoriesAsync({ authentication })).repositories
      : [];
  const names = [...listed.repositories, ...accessible]
    .filter((repository) => repository.owner.toLowerCase() === login.toLowerCase())
    .map((repository) => `${repository.owner}/${repository.name}`);
  return { owner: login, repositories: [...new Set(names)].sort() };
}
