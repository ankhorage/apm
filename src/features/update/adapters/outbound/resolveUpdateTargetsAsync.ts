import { satisfies } from 'semver';

import type { ApmStatusAvailabilityPort } from '../../../../types/status.js';
import type { ApmUpdateCandidate } from '../../../../types/update-repository.js';

/***
 * Resolve the newest stable published version each candidate may use.
 *
 * The registry's latest tag wins; a policy cap below it selects the newest version inside the cap.
 * Missing evidence fails the whole operation so it cannot be mistaken for being current.
 */
export async function resolveUpdateTargetsAsync(
  rootPath: string,
  registry: ApmStatusAvailabilityPort,
  candidates: readonly ApmUpdateCandidate[],
): Promise<readonly (string | undefined)[]> {
  const evidence = await registry.queryAvailabilityAsync({
    rootPath,
    mode: 'refresh',
    packages: candidates.map((candidate, index) => ({
      packageId: String(index),
      name: candidate.packageName,
      role: 'application',
      source: 'registry',
      declaredRange: candidate.allowed,
    })),
  });
  const packages = new Map(evidence.packages.map((item) => [item.packageId, item]));
  return candidates.map((candidate, index) => {
    const item = packages.get(String(index));
    if (item?.state !== 'known' || item.latestVersion === undefined) {
      throw new Error(`No registry evidence for ${candidate.packageName}.`);
    }
    return satisfies(item.latestVersion, candidate.allowed)
      ? item.latestVersion
      : item.compatibleVersion;
  });
}
