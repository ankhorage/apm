import type { ApmMaximizeInput, ApmMaximizeResult } from '../../../types/maximize.js';
import { applyProjectAsync } from '../../apply/composition/applyProjectAsync.js';
import { planInspectedProjectAsync } from '../../plan/composition/planProjectAsync.js';
import { inspectProjectStatusAsync } from '../../status/composition/inspectProjectStatusAsync.js';
import { verifyProjectAsync } from '../../verify/composition/verifyProjectAsync.js';
import { listReconcilersAsync } from '../adapters/outbound/listReconcilersAsync.js';
import { readFailedTargetsAsync } from '../adapters/outbound/readFailedTargetsAsync.js';
import { reconcileProjectAsync } from '../adapters/outbound/reconcileProjectAsync.js';
import { recordFailureAsync } from '../adapters/outbound/recordFailureAsync.js';
import { maximizeDependenciesAsync } from '../application/maximizeDependenciesAsync.js';
import { listDeclarationEvidence } from '../domain/listDeclarationEvidence.js';

/*** Run the shared maximal dependency operation for one local project root. */
export function maximizeProjectAsync(input: ApmMaximizeInput): Promise<ApmMaximizeResult> {
  return maximizeDependenciesAsync(input, {
    planAsync: async ({ rootPath, latestAnkhorage, repository }) => {
      const status = await inspectProjectStatusAsync({ rootPath, availability: 'refresh' });
      const plan = await planInspectedProjectAsync(status, {
        dependencyUpdates: 'maximal',
        maximal: {
          ...(latestAnkhorage === undefined ? {} : { latestAnkhorage }),
          ...(repository === undefined ? {} : { repository }),
        },
      });
      return { plan, declarations: listDeclarationEvidence(status) };
    },
    readFailedTargetsAsync,
    recordFailureAsync,
    listReconcilersAsync,
    applyAsync: (plan, permissions) => applyProjectAsync({ mode: 'start', plan, permissions }),
    verifyAsync: (rootPath, operationId) => verifyProjectAsync({ rootPath, operationId }),
    reconcileAsync: reconcileProjectAsync,
  });
}
