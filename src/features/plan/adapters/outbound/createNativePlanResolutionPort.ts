import { rm } from 'node:fs/promises';

import type {
  ApmPackageManagerPlanCommand,
  ApmPlanCommandResult,
  ApmPlanStage,
} from '../../../../types/plan-staging.js';
import type {
  ApmPlanBlocker,
  ApmPlanResolutionPort,
  ApmPlanResolutionRequest,
  ApmPlanResolutionResult,
} from '../../../../types/plan.js';
import type { ApmStatusDiagnostic } from '../../../../types/status.js';
import { runPackageManagerCommandAsync } from '../../../../utils/runPackageManagerCommandAsync.js';
import { createFailedPlanResolution } from '../../domain/createFailedPlanResolution.js';
import { createPlanResolutionEffects } from '../../domain/createPlanResolutionEffects.js';
import { listUnjustifiedDowngrades } from '../../domain/listUnjustifiedDowngrades.js';

import { applyStagedPlanTargetsAsync } from './applyStagedPlanTargetsAsync.js';
import { buildPackageManagerPlanCommands } from './buildPackageManagerPlanCommands.js';
import { buildPackageManagerPlanReconciliationCommand } from './buildPackageManagerPlanReconciliationCommand.js';
import { collectStagedPlanFileChangesAsync } from './collectStagedPlanFileChangesAsync.js';
import { inspectStagedPlanInventoryAsync } from './inspectStagedPlanInventoryAsync.js';
import { restoreStagedPlanManifestExpectationsAsync } from './restoreStagedPlanManifestExpectationsAsync.js';
import { stagePlanInstallRootAsync } from './stagePlanInstallRootAsync.js';
import { toPlanCommandFailureBlocker } from './toPlanCommandFailureBlocker.js';
import { toPlanResolutionGraph } from './toPlanResolutionGraph.js';
import { validateStagedPlanTargets } from './validateStagedPlanTargets.js';

/*** Create the Node native package-manager resolution adapter used by headless project planning. */
export function createNativePlanResolutionPort(
  /** Environment overrides of every resolver command, for example to withhold access tokens. */
  options: { readonly env?: CommandEnvironment } = {},
): ApmPlanResolutionPort {
  return { resolveAsync: (request) => resolveNativePlanAsync(request, options.env ?? {}) };
}

type CommandEnvironment = Readonly<Record<string, string | undefined>>;

/*** Own disposable staging lifecycle independently from native resolution semantics. */
async function resolveNativePlanAsync(
  request: ApmPlanResolutionRequest,
  env: CommandEnvironment,
): Promise<ApmPlanResolutionResult> {
  const stage = await stagePlanInstallRootAsync(request);
  try {
    return await resolveStagedPlanAsync(request, stage, env);
  } finally {
    await rm(stage.rootPath, { recursive: true, force: true });
  }
}

/*** Resolve one already-staged install root and return only reviewed serializable evidence. */
async function resolveStagedPlanAsync(
  request: ApmPlanResolutionRequest,
  stage: ApmPlanStage,
  env: CommandEnvironment,
): Promise<ApmPlanResolutionResult> {
  const manifestExpectations = await applyStagedPlanTargetsAsync(request, stage);
  const versionResult = await runPackageManagerCommandAsync(
    { executable: request.manager, args: ['--version'] },
    stage.rootPath,
    { lifecycleScripts: false, env },
  );
  if (versionResult.exitCode !== 0) {
    return createFailedPlanResolution(request, [
      toPlanCommandFailureBlocker(request, versionCommand(request), versionResult),
    ]);
  }
  const failed = await runCommandsAsync(
    buildPackageManagerPlanCommands(request),
    stage.rootPath,
    env,
  );
  if (failed !== undefined) return commandFailureResolution(request, failed);
  await restoreStagedPlanManifestExpectationsAsync(stage, manifestExpectations);
  const reconciliationFailure = await reconcileReviewedManifestsAsync(request, stage.rootPath, env);
  if (reconciliationFailure !== undefined) {
    return commandFailureResolution(request, reconciliationFailure);
  }
  return finalizeStagedResolutionAsync(request, stage, manifestExpectations, versionResult);
}

/*** Convert re-inspected staged graph evidence into the final reviewed native resolution. */
async function finalizeStagedResolutionAsync(
  request: ApmPlanResolutionRequest,
  stage: ApmPlanStage,
  manifestExpectations: ReadonlyMap<string, string>,
  versionResult: ApmPlanCommandResult,
): Promise<ApmPlanResolutionResult> {
  const inspection = await inspectStagedPlanInventoryAsync(request, stage);
  if (inspection.root === undefined) {
    return createFailedPlanResolution(
      request,
      [stagedInventoryBlocker(request, inspection.diagnostics)],
      inspection.diagnostics,
    );
  }
  const { root } = inspection;
  const fileChanges = await collectStagedPlanFileChangesAsync(request, stage, manifestExpectations);
  const graph = toPlanResolutionGraph(root, request.installRootId);
  const blockers = [
    ...validateStagedPlanTargets(request, root),
    ...(request.previousPackages === undefined
      ? []
      : listUnjustifiedDowngrades(request.previousPackages, root.lockedPackages)),
    ...fileChanges.blockers,
    ...graph.blockers,
  ];
  return {
    installRootId: request.installRootId,
    installRootPath: request.installRootPath,
    complete: blockers.length === 0,
    manager: request.manager,
    ...managerVersion(versionResult, request),
    ...(root.linker === undefined ? {} : { linker: root.linker }),
    files: fileChanges.files,
    packages: graph.packages,
    artifacts: graph.artifacts,
    effects: createPlanResolutionEffects(),
    blockers,
    diagnostics: root.diagnostics,
  };
}

interface FailedCommand {
  readonly command: ApmPackageManagerPlanCommand;
  readonly result: ApmPlanCommandResult;
}

/*** Reconcile lockfile metadata with reviewed manifests after exact temporary solver constraints. */
async function reconcileReviewedManifestsAsync(
  request: ApmPlanResolutionRequest,
  cwd: string,
  env: CommandEnvironment,
): Promise<FailedCommand | undefined> {
  const pinned = [...request.targets, ...(request.held ?? [])];
  if (!pinned.some(({ direct }) => direct)) return undefined;
  return runCommandsAsync(
    [buildPackageManagerPlanReconciliationCommand(request.manager, request.freshResolution)],
    cwd,
    env,
  );
}

/*** Execute native resolver commands sequentially and return the first command failure with identity intact. */
async function runCommandsAsync(
  commands: readonly ApmPackageManagerPlanCommand[],
  cwd: string,
  env: CommandEnvironment,
): Promise<FailedCommand | undefined> {
  const [command, ...remaining] = commands;
  if (command === undefined) return undefined;
  const result = await runPackageManagerCommandAsync(command, cwd, {
    lifecycleScripts: false,
    env,
  });
  if (result.exitCode !== 0) return { command, result };
  return runCommandsAsync(remaining, cwd, env);
}

/*** Convert one failed native command into a bounded incomplete resolution. */
function commandFailureResolution(
  request: ApmPlanResolutionRequest,
  failed: FailedCommand,
): ApmPlanResolutionResult {
  return createFailedPlanResolution(request, [
    toPlanCommandFailureBlocker(request, failed.command, failed.result),
  ]);
}

/*** Build the manager-version command as stable non-secret blocker evidence. */
function versionCommand(request: ApmPlanResolutionRequest): ApmPackageManagerPlanCommand {
  return { executable: request.manager, args: ['--version'] };
}

/*** Preserve the actual resolver version observed from the staging command. */
function managerVersion(
  result: ApmPlanCommandResult,
  request: ApmPlanResolutionRequest,
): object | Pick<ApmPlanResolutionResult, 'managerVersion'> {
  const actual = result.stdout.trim();
  const version = actual === '' ? request.managerVersion : actual;
  return version === undefined ? {} : { managerVersion: version };
}

/*** Report a staged graph that cannot be parsed while retaining bounded root-cause diagnostics. */
function stagedInventoryBlocker(
  request: ApmPlanResolutionRequest,
  diagnostics: readonly ApmStatusDiagnostic[],
): ApmPlanBlocker {
  const [primary] = diagnostics;
  return {
    code: 'plan.resolution-failed',
    scope: { kind: 'install-root', id: request.installRootId, path: request.installRootPath },
    evidence: [request.manager, ...diagnostics.slice(0, 5).map(({ code }) => code)],
    reason:
      primary === undefined
        ? 'Native package-manager output could not be re-inspected as a complete supported lock graph.'
        : `Native package-manager output is incomplete: ${primary.reason}`,
    nextAction:
      primary?.nextAction ?? 'Use a supported lockfile/linker mode before applying updates.',
  };
}
