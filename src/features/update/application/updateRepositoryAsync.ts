import type {
  ApmUpdateCandidate,
  ApmUpdateEdit,
  ApmUpdateManifest,
  ApmUpdateRepositoryInput,
  ApmUpdateRepositoryPorts,
  ApmUpdateRepositoryResult,
} from '../../../types/update-repository.js';
import { buildUpdateEdits } from '../domain/buildUpdateEdits.js';
import { listReleaseImpactedPackages } from '../domain/listReleaseImpactedPackages.js';
import { selectUpdateCandidates } from '../domain/selectUpdateCandidates.js';

const RULES_REPOSITORY = 'ankhorage/rules-repository';

/*** Build one candidate: manifests, lockfile, managed synchronization and the required Changeset. */
export async function updateRepositoryAsync(
  input: ApmUpdateRepositoryInput,
  ports: ApmUpdateRepositoryPorts,
): Promise<ApmUpdateRepositoryResult> {
  if ((await ports.listChangedFilesAsync()).length > 0) {
    throw new Error('Repository update requires a clean checkout.');
  }
  const before = await ports.readManifestsAsync();
  const ownerBoundaries = findOwnerBoundaries(input, before);
  const candidates = selectUpdateCandidates(
    input.repository,
    before,
    input.selector,
    input.propagated,
  );
  if (candidates.length === 0) {
    return { changedFiles: [], edits: [], ownerBoundaries, releasedPackages: [] };
  }
  const targets = await ports.resolveTargetsAsync(candidates, before);
  const edits = buildUpdateEdits(candidates, targets);

  await applyEditsAsync(input, ports, { candidates, targets, edits });
  await ports.synchronizeAsync({
    toolchainChanged: edits.some(({ name }) => name === '@ankhorage/devtools'),
  });

  const releasedPackages = listReleaseImpactedPackages(before, await ports.readManifestsAsync());
  if (releasedPackages.length > 0) {
    const names = [...new Set(candidates.map(({ name }) => name))].sort();
    await ports.createChangesetAsync(releasedPackages, `Update dependencies: ${names.join(', ')}.`);
  }
  return {
    changedFiles: await ports.listChangedFilesAsync(),
    edits,
    ownerBoundaries,
    releasedPackages,
  };
}

/***
 * Write the edits and their lockfile.
 *
 * Update waves resolve the whole graph anew, so the old lockfile cannot cap transitive versions. A
 * named package update stays narrow.
 */
async function applyEditsAsync(
  { selector }: ApmUpdateRepositoryInput,
  ports: ApmUpdateRepositoryPorts,
  resolved: {
    readonly candidates: readonly ApmUpdateCandidate[];
    readonly edits: readonly ApmUpdateEdit[];
    readonly targets: readonly (string | undefined)[];
  },
): Promise<void> {
  const { candidates, targets, edits } = resolved;
  if (selector.kind === 'package') {
    await ports.writeEditsAsync(edits);
    await ports.updateLockfileAsync(listRootUpdateNames(candidates));
    return;
  }
  // Resolved against the current lockfile, before any manifest changes.
  const lockfile = await ports.resolveLockfileAsync(candidates, targets, edits);
  await ports.writeEditsAsync(edits);
  if (lockfile !== undefined) await ports.writeLockfileAsync(lockfile);
}

/***
 * Name the dependencies the root package installs itself.
 *
 * Naming a peer-only or workspace-only package to `bun update` would add it to the root manifest.
 */
function listRootUpdateNames(candidates: readonly ApmUpdateCandidate[]): readonly string[] {
  const names = candidates
    .filter(
      ({ kind, manifestPath }) =>
        manifestPath === 'package.json' && kind !== 'peer' && kind !== 'peer-optional',
    )
    .map(({ name }) => name);
  return [...new Set(names)].sort();
}

/*** Report the Bun literals only the Rules owner path may update, instead of editing them here. */
function findOwnerBoundaries(
  { repository, selector }: ApmUpdateRepositoryInput,
  manifests: readonly ApmUpdateManifest[],
): readonly string[] {
  if (repository !== RULES_REPOSITORY || selector.kind === 'ankhorage') return [];
  const declared = new Set(
    manifests.flatMap(({ declarations }) => declarations.map(({ name }) => name)),
  );
  return ['bun', '@types/bun']
    .filter((name) => selector.kind === 'external' || selector.name === name)
    .filter((name) => name === 'bun' || declared.has(name))
    .map(
      (name) =>
        `${name}: update the Bun literals and manifest of ${RULES_REPOSITORY} through its owner path.`,
    );
}
