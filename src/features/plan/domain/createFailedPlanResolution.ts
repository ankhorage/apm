import type {
  ApmPlanBlocker,
  ApmPlanResolutionRequest,
  ApmPlanResolutionResult,
} from '../../../types/plan.js';
import type { ApmStatusDiagnostic } from '../../../types/status.js';

import { createPlanResolutionEffects } from './createPlanResolutionEffects.js';

/*** Build one incomplete resolution result without leaking subprocess output or mutating project state. */
export function createFailedPlanResolution(
  request: ApmPlanResolutionRequest,
  blockers: readonly ApmPlanBlocker[],
  diagnostics: readonly ApmStatusDiagnostic[] = [],
): ApmPlanResolutionResult {
  return {
    installRootId: request.installRootId,
    installRootPath: request.installRootPath,
    complete: false,
    manager: request.manager,
    ...(request.managerVersion === undefined ? {} : { managerVersion: request.managerVersion }),
    ...(request.linker === undefined ? {} : { linker: request.linker }),
    files: [],
    packages: [],
    artifacts: [],
    effects: createPlanResolutionEffects(),
    blockers,
    diagnostics,
  };
}
