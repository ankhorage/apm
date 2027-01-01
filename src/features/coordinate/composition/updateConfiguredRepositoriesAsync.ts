import type { ApmCoordinateUpdatesResult } from '../../../types/coordinate-updates.js';
import type { ApmUpdateSelector } from '../../../types/update-repository.js';
import { readApmConfigAsync } from '../../config/adapters/outbound/readApmConfigAsync.js';

import { coordinateUpdatesProjectAsync } from './coordinateUpdatesProjectAsync.js';

/*** Run the shared coordinator for the repositories selected in one APM configuration file. */
export async function updateConfiguredRepositoriesAsync({
  accessToken,
  selector,
  configPath,
}: {
  readonly accessToken: string;
  readonly selector: ApmUpdateSelector;
  /** Defaults to the local `~/.ankh/apm.config.json`. */
  readonly configPath?: string;
}): Promise<ApmCoordinateUpdatesResult> {
  const { repositories } = await readApmConfigAsync(configPath);
  if (repositories.length === 0) {
    throw new Error('No repositories are configured. Run apm config first.');
  }
  return coordinateUpdatesProjectAsync({ accessToken, repositories, selector });
}
