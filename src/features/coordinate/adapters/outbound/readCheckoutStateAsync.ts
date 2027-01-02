import { createHash } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import path from 'node:path';

import { isMissingPathError } from '@ankhorage/utility/node/fs';

import type { ApmCoordinatedRepository } from '../../../../types/coordinate-updates.js';
import type { ApmStatusAvailabilityPort } from '../../../../types/status.js';
import type {
  ApmUpdateEdit,
  ApmUpdateManifest,
  ApmUpdateSelector,
} from '../../../../types/update-repository.js';
import { createNpmPackageVersionsPort } from '../../../resolution/adapters/outbound/createNpmPackageVersionsPort.js';
import { readUpdateManifestsAsync } from '../../../update/adapters/outbound/readUpdateManifestsAsync.js';
import { resolveFreshLockfileAsync } from '../../../update/adapters/outbound/resolveFreshLockfileAsync.js';
import { resolveUpdateTargetsAsync } from '../../../update/adapters/outbound/resolveUpdateTargetsAsync.js';
import { runUpdateCommandAsync } from '../../../update/adapters/outbound/runUpdateCommandAsync.js';
import { buildUpdateEdits } from '../../../update/domain/buildUpdateEdits.js';
import { listReleaseImpactedPackages } from '../../../update/domain/listReleaseImpactedPackages.js';
import { selectUpdateCandidates } from '../../../update/domain/selectUpdateCandidates.js';

import { runGitAsync } from './runGitAsync.js';

interface CheckoutStateInput {
  readonly accessToken: string;
  readonly propagated: readonly string[];
  readonly registry: ApmStatusAvailabilityPort;
  readonly repository: string;
  readonly rootPath: string;
  readonly selector: ApmUpdateSelector;
}

/*** Observe pending updates and releases of one default-branch checkout without changing it. */
export async function readCheckoutStateAsync({
  repository,
  rootPath,
  accessToken,
  selector,
  propagated,
  registry,
}: CheckoutStateInput): Promise<ApmCoordinatedRepository> {
  const revision = (await runGitAsync(['rev-parse', 'HEAD'], rootPath, accessToken)).trim();
  const manifests = await readUpdateManifestsAsync(rootPath);
  const versions = createNpmPackageVersionsPort(rootPath, {
    env: { ...process.env, GH_TOKEN: undefined, GITHUB_TOKEN: undefined },
  });
  const unreleased = await listUnreleasedAsync(rootPath, manifests, registry);
  const candidates = selectUpdateCandidates(repository, manifests, selector, propagated);
  if (candidates.length > 0) await installExpoAsync(rootPath, manifests);
  const targets =
    candidates.length === 0
      ? []
      : await resolveUpdateTargetsAsync({
          rootPath,
          repository,
          candidates,
          manifests,
          versions,
        });
  const edits = buildUpdateEdits(candidates, targets);
  // A repository which awaits its release only needs no new lock graph yet.
  const isWave = selector.kind !== 'package' && candidates.length > 0 && unreleased.length === 0;
  const lockfile = isWave
    ? await resolveFreshLockfileAsync({ rootPath, candidates, targets, edits })
    : undefined;
  return {
    repository,
    revision,
    packages: manifests.map((manifest) => ({ ...manifest, repository })),
    edits,
    ...(lockfile === undefined
      ? {}
      : { lockfileDigest: createHash('sha256').update(lockfile).digest('hex') }),
    releases: listReleaseImpactedPackages(manifests, applyEdits(manifests, edits)),
    unreleased,
  };
}

/*** Describe the manifests as the edits would leave them. */
function applyEdits(
  manifests: readonly ApmUpdateManifest[],
  edits: readonly ApmUpdateEdit[],
): readonly ApmUpdateManifest[] {
  return manifests.map((manifest) => ({
    ...manifest,
    declarations: manifest.declarations.map((declaration) => {
      const edit = edits.find(
        ({ manifestPath, kind, name }) =>
          manifestPath === manifest.manifestPath &&
          kind === declaration.kind &&
          name === declaration.name,
      );
      return edit === undefined ? declaration : { ...declaration, range: edit.targetRange };
    }),
  }));
}

/*** Expo compatibility evidence is only readable from an installed checkout. */
async function installExpoAsync(
  rootPath: string,
  manifests: readonly ApmUpdateManifest[],
): Promise<void> {
  const usesExpo = manifests.some(({ declarations }) =>
    declarations.some(({ name }) => name === 'expo'),
  );
  if (!usesExpo) return;
  await runUpdateCommandAsync(
    'bun',
    ['install', '--frozen-lockfile', '--ignore-scripts'],
    rootPath,
  );
}

/***
 * Name the public packages whose release is still in flight.
 *
 * Pending Changesets mean the release workflow has not versioned yet; a manifest version missing
 * from the registry means it has not published yet.
 */
async function listUnreleasedAsync(
  rootPath: string,
  manifests: readonly ApmUpdateManifest[],
  registry: ApmStatusAvailabilityPort,
): Promise<readonly string[]> {
  const published = manifests.flatMap(({ isPrivate, name, version }) =>
    isPrivate || name === undefined || version === undefined ? [] : [{ name, version }],
  );
  if (published.length === 0) return [];
  if (await hasPendingChangesetsAsync(rootPath)) return published.map(({ name }) => name).sort();
  const evidence = await registry.queryAvailabilityAsync({
    rootPath,
    mode: 'refresh',
    packages: published.map(({ name, version }) => ({
      packageId: name,
      name,
      role: 'application',
      source: 'registry',
      declaredRange: version,
    })),
  });
  return evidence.packages
    .filter((item) => {
      // A package which was never published has no release in flight without a Changeset.
      if (item.reason === 'Registry request failed with HTTP 404.') return false;
      if (item.state !== 'known') throw new Error(`No registry evidence for ${item.name}.`);
      return item.compatibleVersion === undefined;
    })
    .map(({ name }) => name)
    .sort();
}

/*** Detect Changesets which the release workflow has not consumed yet. */
async function hasPendingChangesetsAsync(rootPath: string): Promise<boolean> {
  try {
    const files = await readdir(path.join(rootPath, '.changeset'));
    return files.some((file) => file.endsWith('.md') && file !== 'README.md');
  } catch (error) {
    if (isMissingPathError(error)) return false;
    throw error;
  }
}
