import { setTimeout as delayAsync } from 'node:timers/promises';

import type {
  ApmCoordinateUpdatesInput,
  ApmCoordinateUpdatesResult,
} from '../../../types/coordinate-updates.js';
import { createNpmRegistryAvailabilityPort } from '../../status/adapters/outbound/createNpmRegistryAvailabilityPort.js';
import { publishCandidateAsync } from '../adapters/outbound/publishCandidateAsync.js';
import { readCheckoutStateAsync } from '../adapters/outbound/readCheckoutStateAsync.js';
import { readGitHubPullStateAsync } from '../adapters/outbound/readGitHubPullStateAsync.js';
import { readPublishedVersionsAsync } from '../adapters/outbound/readPublishedVersionsAsync.js';
import { requestGitHubAsync } from '../adapters/outbound/requestGitHubAsync.js';
import { withCheckoutAsync } from '../adapters/outbound/withCheckoutAsync.js';
import { coordinateUpdatesAsync } from '../application/coordinateUpdatesAsync.js';

const OBSERVATION_PAUSE_MS = 15_000;

/***
 * Run the coordinator against GitHub and the npm registry.
 *
 * The manual commands and unattended automation use this same runner. It never publishes packages
 * and never changes repository protections.
 */
export function coordinateUpdatesProjectAsync(
  input: ApmCoordinateUpdatesInput & { readonly accessToken: string },
): Promise<ApmCoordinateUpdatesResult> {
  const { accessToken } = input;
  // Release verification must observe new publications, so registry evidence is never cached.
  // A repository's own .npmrc must not be able to interpolate the repository access token.
  const registry = createNpmRegistryAvailabilityPort({
    cacheTtlMs: 0,
    env: { ...process.env, GH_TOKEN: undefined, GITHUB_TOKEN: undefined },
  });
  return coordinateUpdatesAsync(input, {
    readRepositoryAsync: (repository, selector, propagated) =>
      withCheckoutAsync(repository, accessToken, (rootPath) =>
        readCheckoutStateAsync({
          repository,
          rootPath,
          accessToken,
          selector,
          propagated,
          registry,
        }),
      ),
    readPublishedVersionsAsync: (names) => readPublishedVersionsAsync(registry, names),
    publishCandidateAsync: (state, selector, propagated) =>
      publishCandidateAsync({ accessToken, state, selector, propagated }),
    readPullAsync: (pull) => readGitHubPullStateAsync({ accessToken, pull }),
    mergePullAsync: async ({ repository, number, headSha }) => {
      await requestGitHubAsync({
        accessToken,
        path: `/repos/${repository}/pulls/${number}/merge`,
        method: 'PUT',
        body: { merge_method: 'squash', sha: headSha },
      });
      // The repository may already delete merged branches itself.
      await requestGitHubAsync({
        accessToken,
        path: `/repos/${repository}/git/refs/heads/apm/update`,
        method: 'DELETE',
      }).catch(() => undefined);
    },
    waitAsync: () => delayAsync(OBSERVATION_PAUSE_MS),
  });
}
