import path from 'node:path';

import type { ApmPlanDependencyTarget } from '../../../../types/plan.js';
import type { ApmStatusResult } from '../../../../types/status.js';
import type { ApmUpdateCandidate, ApmUpdateEdit } from '../../../../types/update-repository.js';
import { createNativePlanResolutionPort } from '../../../plan/adapters/outbound/createNativePlanResolutionPort.js';
import {
  buildHeldTargets,
  buildMaximalTargets,
  listMaximalDeclarations,
  type MaximalDeclaration,
} from '../../../plan/domain/buildMaximalTargets.js';
import { buildPlanResolutionRequests } from '../../../plan/domain/buildPlanResolutionRequests.js';
import { normalizePlanPolicy } from '../../../plan/domain/normalizePlanPolicy.js';
import { selectionKey } from '../../../resolution/domain/selectionKey.js';
import { inspectProjectStatusAsync } from '../../../status/composition/inspectProjectStatusAsync.js';

export interface ResolveFreshLockfileInput {
  readonly candidates: readonly ApmUpdateCandidate[];
  readonly edits: readonly ApmUpdateEdit[];
  readonly rootPath: string;
  /** Jointly resolved version per candidate. */
  readonly targets: readonly (string | undefined)[];
}

/***
 * Resolve the repository lockfile anew with the native maximal planning resolution.
 *
 * Returns the new `bun.lock` content, or `undefined` when it is identical to the current one. The
 * checkout is not changed; blockers such as a silent transitive downgrade fail the operation.
 */
export async function resolveFreshLockfileAsync(
  input: ResolveFreshLockfileInput,
): Promise<string | undefined> {
  const status = await inspectProjectStatusAsync({
    rootPath: input.rootPath,
    availability: 'offline',
  });
  const request = buildRequest(status, input);
  // Repository configuration must not be able to interpolate the access token.
  const port = createNativePlanResolutionPort({
    env: { GH_TOKEN: undefined, GITHUB_TOKEN: undefined },
  });
  const result = await port.resolveAsync(request);
  if (result.blockers.length > 0) {
    throw new Error(
      result.blockers.map((item) => `${item.reason} ${item.evidence.join('; ')}`).join('\n'),
    );
  }
  return result.files.find((file) => file.path.endsWith('bun.lock'))?.afterContent;
}

/*** Pin candidates to their resolved versions and everything else to the locked ones. */
function buildRequest(status: ApmStatusResult, input: ResolveFreshLockfileInput) {
  const root = status.installRoots.find(({ manager }) => manager.name === 'bun');
  if (root === undefined) throw new Error('Repository update requires a Bun install root.');
  const declarations = listMaximalDeclarations(status, root).map((declaration) => ({
    ...declaration,
    manifestPath: toRelative(status.rootPath, declaration.manifestPath),
  }));
  const versions = new Map(
    input.candidates.flatMap((candidate, index) => {
      const target = input.targets.at(index);
      return target === undefined ? [] : [[selectionKey(candidate), target] as const];
    }),
  );
  const moving = buildMaximalTargets(root.id, declarations, versions).map((target) =>
    withEditedRange(target, declarations, input.edits),
  );
  const held = buildHeldTargets(root.id, declarations, moving);
  const policy = normalizePlanPolicy({ dependencyUpdates: 'maximal' });
  const [request] = buildPlanResolutionRequests(
    { ...status, installRoots: [root] },
    policy,
    moving,
    held,
  ).requests;
  if (request === undefined) throw new Error('The repository install root cannot be resolved.');
  return request;
}

/*** Use exactly the range the update writes, or keep the declared one. */
function withEditedRange(
  target: ApmPlanDependencyTarget,
  declarations: readonly MaximalDeclaration[],
  edits: readonly ApmUpdateEdit[],
): ApmPlanDependencyTarget {
  const matches = (item: { readonly manifestPath: string; readonly name: string }) =>
    item.manifestPath === target.ownerPath && item.name === target.name;
  const edit = edits.find((item) => matches(item) && item.kind === target.kind);
  const declared = declarations.find((item) => matches(item) && item.kind === target.kind);
  const targetRange = edit?.targetRange ?? declared?.range;
  return targetRange === undefined ? target : { ...target, targetRange };
}

/*** Name a manifest the way the update manifests do. */
function toRelative(rootPath: string, manifestPath: string): string {
  return path.relative(rootPath, path.resolve(rootPath, manifestPath)).split(path.sep).join('/');
}
