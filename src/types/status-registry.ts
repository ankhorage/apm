export interface ApmRegistryConfig {
  readonly defaultRegistry: string;
  readonly scopedRegistries: ReadonlyMap<string, string>;
  readonly values: ReadonlyMap<string, string>;
}

export interface ApmRegistryMetadata {
  readonly versions: readonly string[];
  readonly latestVersion?: string;
}

export interface ApmRegistryCacheEntry {
  readonly checkedAt: string;
  readonly fetchedAt: number;
  readonly metadata: ApmRegistryMetadata;
  readonly registry: string;
}
