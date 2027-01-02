import { homedir } from 'node:os';

import { valid } from 'semver';

import { isRecord } from '@ankhorage/utility/object';

import type { ApmRegistryAvailabilityOptions } from '../../../../types/registry.js';
import type {
  ApmPackageVersionsPort,
  ApmRegistryPackageVersions,
  ApmResolutionPeer,
  ApmResolutionVersion,
} from '../../../../types/resolution.js';
import { createRegistryPackageRequest } from '../../../../utils/createRegistryPackageRequest.js';
import { readRegistryConfigAsync } from '../../../../utils/readRegistryConfigAsync.js';

/***
 * Read published versions with their peer and engine requirements as data only.
 *
 * Results are memoized for the lifetime of the port, so one resolution sees one registry snapshot.
 */
export function createNpmPackageVersionsPort(
  rootPath: string,
  options: Pick<ApmRegistryAvailabilityOptions, 'env' | 'fetchFn' | 'home'> = {},
): ApmPackageVersionsPort {
  const fetchFn = options.fetchFn ?? ((input, init) => fetch(input, init));
  const cache = new Map<string, Promise<ApmRegistryPackageVersions>>();
  const readAsync = async (name: string): Promise<ApmRegistryPackageVersions> => {
    const config = await readRegistryConfigAsync({
      env: options.env ?? process.env,
      home: options.home ?? homedir(),
      rootPath,
    });
    const { url, headers } = createRegistryPackageRequest(name, config);
    const response = await fetchFn(url, { headers, signal: AbortSignal.timeout(30_000) });
    if (!response.ok) {
      throw new Error(`Registry request for ${name} failed with HTTP ${response.status}.`);
    }
    return parsePackageVersions(name, await response.json());
  };
  return {
    readVersionsAsync: (name) => {
      const cached = cache.get(name) ?? readAsync(name);
      cache.set(name, cached);
      return cached;
    },
  };
}

/*** Keep only the declarative fields the compatibility search consumes. */
function parsePackageVersions(name: string, value: unknown): ApmRegistryPackageVersions {
  if (!isRecord(value) || !isRecord(value.versions)) {
    throw new Error(`Invalid registry metadata for ${name}.`);
  }
  const versions = Object.entries(value.versions).flatMap(([version, manifest]) =>
    valid(version) === null || !isRecord(manifest) ? [] : [parseVersion(version, manifest)],
  );
  const tags = isRecord(value['dist-tags']) ? value['dist-tags'] : {};
  return {
    versions,
    ...(typeof tags.latest === 'string' ? { latestVersion: tags.latest } : {}),
  };
}

/*** Parse one version manifest without executing or trusting any other field. */
function parseVersion(
  version: string,
  manifest: Readonly<Record<string, unknown>>,
): ApmResolutionVersion {
  const engines = isRecord(manifest.engines) ? manifest.engines : {};
  return {
    version,
    peers: parsePeers(manifest),
    ...(manifest.deprecated === undefined ? {} : { deprecated: true }),
    ...(typeof engines.node === 'string' ? { nodeEngine: engines.node } : {}),
  };
}

/*** Combine peer ranges with their optional markers. */
function parsePeers(
  manifest: Readonly<Record<string, unknown>>,
): Readonly<Record<string, ApmResolutionPeer>> {
  if (!isRecord(manifest.peerDependencies)) return {};
  const meta = new Map(
    isRecord(manifest.peerDependenciesMeta) ? Object.entries(manifest.peerDependenciesMeta) : [],
  );
  return Object.fromEntries(
    Object.entries(manifest.peerDependencies).flatMap(([peer, range]) => {
      if (typeof range !== 'string') return [];
      const marker = meta.get(peer);
      return [[peer, { range, optional: isRecord(marker) && marker.optional === true }]];
    }),
  );
}
