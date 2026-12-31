import type { GitHubRepositoryUserAuthentication } from '@ankhorage/repository/github';

import type { ApmConfigureResult } from '../../../types/apm-config.js';
import { askTerminalOwnerAsync } from '../adapters/outbound/askTerminalOwnerAsync.js';
import { listGitHubOwnerRepositoriesAsync } from '../adapters/outbound/listGitHubOwnerRepositoriesAsync.js';
import { readApmConfigAsync } from '../adapters/outbound/readApmConfigAsync.js';
import { selectWithTerminalChecklistAsync } from '../adapters/outbound/selectWithTerminalChecklistAsync.js';
import { writeApmConfigAsync } from '../adapters/outbound/writeApmConfigAsync.js';
import { configureAsync } from '../application/configureAsync.js';

interface ConfigureProjectInput {
  readonly authentication: GitHubRepositoryUserAuthentication;
  readonly configPath: string;
}

/*** Wire the configuration use case to GitHub, the local JSON file and the process terminal. */
export function configureProjectAsync({
  authentication,
  configPath,
}: ConfigureProjectInput): Promise<ApmConfigureResult> {
  return configureAsync({
    readConfigAsync: () => readApmConfigAsync(configPath),
    writeConfigAsync: (config) => writeApmConfigAsync(config, configPath),
    askOwnerAsync: (defaultOwner) =>
      askTerminalOwnerAsync(defaultOwner, process.stdin, process.stdout),
    listRepositoriesAsync: (owner) => listGitHubOwnerRepositoriesAsync(owner, authentication),
    selectRepositoriesAsync: (checklist) =>
      selectWithTerminalChecklistAsync(checklist, process.stdin, process.stdout),
  });
}
