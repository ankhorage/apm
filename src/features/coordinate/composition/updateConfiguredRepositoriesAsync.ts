import type { ApmCoordinateUpdatesResult } from '../../../types/coordinate-updates.js';
import type { ApmUpdateSelector } from '../../../types/update-repository.js';
import { readApmConfigAsync } from '../../config/adapters/outbound/readApmConfigAsync.js';

import { coordinateUpdatesProjectAsync } from './coordinateUpdatesProjectAsync.js';

/*** Run the shared coordinator for the repositories selected in the local APM configuration. */
export async function updateConfiguredRepositoriesAsync({
  accessToken,
  selector,
}: {
  readonly accessToken: string;
  readonly selector: ApmUpdateSelector;
}): Promise<ApmCoordinateUpdatesResult> {
  const { repositories } = await readApmConfigAsync();
  if (repositories.length === 0) {
    throw new Error('No repositories are configured. Run apm config first.');
  }
  return coordinateUpdatesProjectAsync({ accessToken, repositories, selector });
}
