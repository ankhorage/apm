export type ApmRegistryFetch = (
  input: Request | string | URL,
  init?: RequestInit,
) => Promise<Response>;

export interface ApmRegistryRequestOptions {
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly fetchFn?: ApmRegistryFetch;
  readonly home?: string;
}

export interface ApmRegistryAvailabilityOptions extends ApmRegistryRequestOptions {
  readonly cacheTtlMs?: number;
  /** Maximum simultaneous registry requests per inspection (default 8, supported range 1–64). */
  readonly concurrency?: number;
  /** Maximum distinct registry names selected per inspection (default 4096); cached evidence still applies outside this budget. */
  readonly maxRequests?: number;
  readonly now?: () => number;
}
