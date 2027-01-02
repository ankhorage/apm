import { describe, expect, test } from 'bun:test';

import type { ApmPlanDependencyTarget, ApmPlanResolutionResult } from '../../../types/plan.js';

import { listRejectedMaximalVersions } from './listRejectedMaximalVersions.js';

const target: ApmPlanDependencyTarget = {
  direct: true,
  installRootId: '.',
  name: 'react',
  packageId: 'react',
  reason: 'maximal',
  source: 'latest',
  targetVersion: '20.0.0',
};

describe('listRejectedMaximalVersions', () => {
  test('rejects a changed target which violates a transitive Bun peer range', () => {
    const lock = `{
      "packages": {
        "react": ["react@20.0.0", "", {}, "sha"],
        "helper": ["helper@1.0.0", "", { "peerDependencies": { "react": "^19.0.0" } }, "sha"],
      },
    }`;
    const resolution = {
      blockers: [],
      files: [{ path: 'bun.lock', kind: 'update', afterContent: lock }],
    } as unknown as ApmPlanResolutionResult;

    expect(listRejectedMaximalVersions([resolution], [target]).rejected).toEqual(['react@20.0.0']);
  });

  test('accepts a satisfied graph', () => {
    const resolution = { blockers: [], files: [] } as unknown as ApmPlanResolutionResult;

    expect(listRejectedMaximalVersions([resolution], [target]).evidence).toEqual([]);
  });
});
