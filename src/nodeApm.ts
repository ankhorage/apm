export {
  APM_PLAN_SUPPORT,
  APM_STATUS_SUPPORT,
  applyAsync,
  coordinateUpdatesAsync,
  evaluatePackageHealth,
  maximizeDependenciesAsync,
  parseApmConfig,
  planAsync,
  planReleaseOrder,
  resolveMigrationPath,
  statusAsync,
  validatePackageUpdateMetadata,
  validateSavedPlanAsync,
  validateUpdateDescriptor,
  validateUpdateExtensionBinding,
  validateUpdateExtensionCapabilities,
  verifyAsync,
} from './apm.js';
export { createNodeApplyLockPort } from './features/apply/adapters/outbound/createNodeApplyLockPort.js';
export { applyProjectAsync } from './features/apply/composition/applyProjectAsync.js';
export { readApmConfigAsync } from './features/config/adapters/outbound/readApmConfigAsync.js';
export { coordinateUpdatesProjectAsync } from './features/coordinate/composition/coordinateUpdatesProjectAsync.js';
export { maximizeProjectAsync } from './features/maximize/composition/maximizeProjectAsync.js';
export { createNativePlanResolutionPort } from './features/plan/adapters/outbound/createNativePlanResolutionPort.js';
export { createSha256PlanDigestPort } from './features/plan/adapters/outbound/createSha256PlanDigestPort.js';
export { planProjectAsync } from './features/plan/composition/planProjectAsync.js';
export { createNpmRegistryAvailabilityPort } from './features/status/adapters/outbound/createNpmRegistryAvailabilityPort.js';
export { inspectDependencyInventoryAsync } from './features/status/adapters/outbound/inspectDependencyInventoryAsync.js';
export { statusProjectAsync } from './features/status/composition/statusProjectAsync.js';
export { resolveNpmExtensionArtifactIdentityAsync } from './features/update-protocol/adapters/outbound/resolveNpmExtensionArtifactIdentityAsync.js';
export { updateRepositoryProjectAsync } from './features/update/composition/updateRepositoryProjectAsync.js';
export { verifyProjectAsync } from './features/verify/composition/verifyProjectAsync.js';
export type * from './types/public.js';
