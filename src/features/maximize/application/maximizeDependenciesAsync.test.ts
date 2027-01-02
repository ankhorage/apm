import { describe, expect, test } from 'bun:test';

import type { ApmFailedTarget, ApmMaximizePorts } from '../../../types/maximize.js';
import type { ApmPlanResult } from '../../../types/plan.js';

import { maximizeDependenciesAsync } from './maximizeDependenciesAsync.js';

const declaration = {
  declaredRange: '^7.0.0',
  installedVersion: '7.0.0',
  installRootId: '.',
  kind: 'dependency',
  lockedVersion: '7.0.0',
  name: 'semver',
  ownerPath: 'package.json',
} as const;

const plan = (complete: boolean) =>
  ({
    complete,
    rootPath: '/project',
    files: [],
    blockers: complete
      ? []
      : [
          {
            code: 'plan.maximal-unsatisfiable',
            scope: { id: 'semver', kind: 'package' },
            evidence: ['allowed:<7.0.0'],
            reason: 'No version.',
          },
        ],
    targets: [
      {
        installRootId: '.',
        kind: 'dependency',
        name: 'semver',
        ownerPath: 'package.json',
        targetVersion: '8.0.0',
      },
    ],
  }) as unknown as ApmPlanResult;

function ports(complete: boolean, failures: readonly ApmFailedTarget[] = []): ApmMaximizePorts {
  const unexpected = () => Promise.reject(new Error('Must not mutate.'));
  return {
    planAsync: () => Promise.resolve({ plan: plan(complete), declarations: [declaration] }),
    readFailedTargetsAsync: () => Promise.resolve(failures),
    recordFailureAsync: unexpected,
    listReconcilersAsync: () => Promise.resolve(['./node_modules/.bin/expo install --fix']),
    applyAsync: unexpected,
    verifyAsync: unexpected,
    reconcileAsync: unexpected,
  };
}

describe('maximizeDependenciesAsync', () => {
  test('reports a jointly feasible target without mutating', async () => {
    const result = await maximizeDependenciesAsync({ rootPath: '.', mode: 'plan' }, ports(true));

    expect(result.status).toBe('planned');
    expect(result.packages[0]).toMatchObject({
      state: 'available',
      update: 'major',
      targetVersion: '8.0.0',
    });
  });

  test('distinguishes blocked evidence from a recorded failure', async () => {
    const blocked = await maximizeDependenciesAsync({ rootPath: '.', mode: 'apply' }, ports(false));
    const failed = await maximizeDependenciesAsync(
      { rootPath: '.', mode: 'plan' },
      ports(true, [
        { installRootId: '.', name: 'semver', targetVersion: '7.1.0', reason: 'Install failed.' },
      ]),
    );

    expect(blocked.status).toBe('blocked');
    expect(blocked.packages[0]?.state).toBe('blocked');
    expect(failed.packages[0]).toMatchObject({ state: 'failed', update: 'minor' });
  });

  test('requires owner-code permission before writing anything', async () => {
    const result = await maximizeDependenciesAsync({ rootPath: '.', mode: 'apply' }, ports(true));

    expect(result.blockers[0]?.code).toBe('maximize.permission-required');
  });
});
