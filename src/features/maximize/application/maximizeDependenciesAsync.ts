import type {
  ApmMaximizeBlocker,
  ApmMaximizeInput,
  ApmMaximizePorts,
  ApmMaximizeResult,
} from '../../../types/maximize.js';
import { evaluatePackageHealth } from '../domain/evaluatePackageHealth.js';

const NO_PERMISSIONS = { externalEffects: false, lifecycleScripts: false, ownerCode: false };

/***
 * Plan the maximal compatible configuration and, when requested, apply and verify it in one step.
 *
 * Apply mode runs the same reviewed plan through apply and verify before owner reconciliation.
 * Owner commands require `ownerCode` permission, which is checked before anything is written.
 */
export async function maximizeDependenciesAsync(
  input: ApmMaximizeInput,
  ports: ApmMaximizePorts,
): Promise<ApmMaximizeResult> {
  const { declarations, plan } = await ports.planAsync(input);
  const failures = await ports.readFailedTargetsAsync(input.rootPath);
  const base = {
    schemaVersion: 1 as const,
    operation: 'maximize' as const,
    rootPath: plan.rootPath,
    plan,
    packages: evaluatePackageHealth(declarations, plan, failures),
  };
  const blockers = plan.blockers.map(toBlocker);
  if (!plan.complete) return { ...base, status: 'blocked', blockers };
  const isCurrent = plan.targets.length === 0 && plan.files.length === 0;
  if (input.mode === 'plan' || isCurrent) {
    return { ...base, status: isCurrent ? 'current' : 'planned', blockers };
  }
  const permissions = input.permissions ?? NO_PERMISSIONS;
  const reconcilers = await ports.listReconcilersAsync(plan.rootPath);
  if (reconcilers.length > 0 && !permissions.ownerCode) {
    return {
      ...base,
      status: 'blocked',
      blockers: [
        {
          code: 'maximize.permission-required',
          evidence: reconcilers,
          reason: 'This project needs owner commands which require explicit owner-code permission.',
        },
      ],
    };
  }
  return { ...base, ...(await installAsync(plan, permissions, ports)) };
}

/*** Apply, verify and reconcile one complete plan, stopping at the first failure. */
async function installAsync(
  plan: ApmMaximizeResult['plan'],
  permissions: NonNullable<ApmMaximizeInput['permissions']>,
  ports: ApmMaximizePorts,
): Promise<Pick<ApmMaximizeResult, 'apply' | 'blockers' | 'reconcile' | 'status' | 'verify'>> {
  const apply = await ports.applyAsync(plan, permissions);
  if (apply.status !== 'completed') {
    return { apply, status: 'failed', blockers: apply.blockers.map(toBlocker) };
  }
  const verify = await ports.verifyAsync(plan.rootPath, apply.operationId);
  if (!verify.verified) {
    const blockers = verify.checks
      .filter(({ status }) => status !== 'passed')
      .map(({ id, evidence, reason }) => ({
        code: 'maximize.verify-failed',
        evidence,
        reason: reason ?? id,
      }));
    return { apply, verify, status: 'failed', blockers };
  }
  const reconcile = await ports.reconcileAsync(plan);
  const isReconciled = reconcile.state !== 'failed';
  return {
    apply,
    verify,
    reconcile,
    status: isReconciled ? 'updated' : 'failed',
    blockers: isReconciled
      ? []
      : [
          {
            code: 'maximize.reconcile-conflict',
            evidence: reconcile.evidence,
            reason: 'Owner reconciliation failed or contradicted the reviewed resolution.',
          },
        ],
  };
}

/*** Keep the stable identity of plan, apply and verify blockers. */
function toBlocker({ code, evidence, reason }: ApmMaximizeBlocker): ApmMaximizeBlocker {
  return { code, evidence, reason };
}
