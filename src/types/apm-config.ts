/** The single persisted selection of GitHub repositories managed automatically by APM. */
export interface ApmConfig {
  readonly repositories: readonly string[];
}

export interface ApmOwnerRepositories {
  readonly owner: string;
  readonly repositories: readonly string[];
}

export interface ApmChecklist {
  readonly cursor: number;
  readonly items: readonly string[];
  readonly selected: ReadonlySet<string>;
}

export type ApmChecklistKey = 'all' | 'down' | 'toggle' | 'up';

export interface ApmConfigPorts {
  readonly askOwnerAsync: (defaultOwner: string | undefined) => Promise<string | undefined>;
  readonly listRepositoriesAsync: (owner: string) => Promise<ApmOwnerRepositories>;
  readonly readConfigAsync: () => Promise<ApmConfig>;
  readonly selectRepositoriesAsync: (
    checklist: ApmChecklist,
  ) => Promise<readonly string[] | undefined>;
  readonly writeConfigAsync: (config: ApmConfig) => Promise<void>;
}

export type ApmConfigureResult =
  | { readonly config: ApmConfig; readonly owner: string; readonly status: 'saved' }
  | { readonly owner: string; readonly status: 'empty' }
  | { readonly status: 'cancelled' };
