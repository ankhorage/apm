import type {
  ApmUpdateEdit,
  ApmUpdateManifest,
  ApmUpdateRepositoryInput,
  ApmUpdateRepositoryPorts,
  ApmUpdateRepositoryResult,
} from '../../../types/update-repository.js';
import { listReleaseImpactedPackages } from '../domain/listReleaseImpactedPackages.js';
import { rewriteDeclaredRange } from '../domain/rewriteDeclaredRange.js';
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
  const candidates = selectUpdateCandidates(input.repository, before, input.selector);
  if (candidates.length === 0) {
    return { changedFiles: [], edits: [], ownerBoundaries, releasedPackages: [] };
  }
  const targets = await ports.resolveTargetsAsync(candidates);
  const edits = candidates.flatMap((candidate, index): readonly ApmUpdateEdit[] => {
    const target = targets.at(index);
    if (target === undefined) return [];
    const targetRange = rewriteDeclaredRange(candidate, target);
    const { kind, manifestPath, name, range } = candidate;
    return targetRange === range ? [] : [{ kind, manifestPath, name, range, targetRange }];
  });

  await ports.writeEditsAsync(edits);
  await ports.updateLockfileAsync([...new Set(candidates.map(({ name }) => name))].sort());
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
