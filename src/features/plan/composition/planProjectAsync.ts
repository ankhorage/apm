import metadata from '../../../../package.json' with { type: 'json' };
import type {
  ApmPlanInput,
  ApmPlanProjectInput,
  ApmPlanProjectOptions,
  ApmPlanResult,
} from '../../../types/plan.js';
import type { ApmStatusResult } from '../../../types/status.js';
import { createNpmPackageVersionsPort } from '../../resolution/adapters/outbound/createNpmPackageVersionsPort.js';
import { inspectProjectStatusAsync } from '../../status/composition/inspectProjectStatusAsync.js';
import { createNativePlanResolutionPort } from '../adapters/outbound/createNativePlanResolutionPort.js';
import { createNodeMaximalSelectionPort } from '../adapters/outbound/createNodeMaximalSelectionPort.js';
import { createSha256PlanDigestPort } from '../adapters/outbound/createSha256PlanDigestPort.js';
import { planAsync } from '../application/planAsync.js';

const digestPort = createSha256PlanDigestPort();
const resolutionPort = createNativePlanResolutionPort();

/*** Compose project status and native Node planning adapters behind the shared headless plan use case. */
export async function planProjectAsync(
  input: ApmPlanProjectInput,
  options: ApmPlanProjectOptions = {},
): Promise<ApmPlanResult> {
  const status = await inspectProjectStatusAsync(
    {
      rootPath: input.rootPath,
      availability: input.availability ?? 'refresh',
    },
    options.status,
  );
  return planInspectedProjectAsync(status, input.policy, options);
}

/*** Plan from already inspected status with the same native Node adapters. */
export function planInspectedProjectAsync(
  status: ApmStatusResult,
  policy: ApmPlanInput['policy'],
  options: ApmPlanProjectOptions = {},
): Promise<ApmPlanResult> {
  return planAsync(
    {
      status,
      ...(policy === undefined ? {} : { policy }),
      executor: {
        apmVersion: metadata.version,
        runtime: 'node',
        runtimeVersion: process.versions.node,
      },
    },
    {
      digest: digestPort,
      resolution: resolutionPort,
      maximal: createNodeMaximalSelectionPort(createNpmPackageVersionsPort(status.rootPath)),
      ...(options.protocol === undefined ? {} : { protocol: options.protocol }),
    },
  );
}
