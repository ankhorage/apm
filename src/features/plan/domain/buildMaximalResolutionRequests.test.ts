import { describe, expect, test } from 'bun:test';

import type { ApmStatusResult } from '../../../types/status.js';

import { buildPlanResolutionRequests } from './buildPlanResolutionRequests.js';
import { normalizePlanPolicy } from './normalizePlanPolicy.js';

const status = {
  rootPath: '/project',
  dependencies: [],
  installRoots: [
    {
      id: '.',
      rootPath: '/project',
      packagePaths: ['/project'],
      declarations: [{ kind: 'dependency', name: 'semver', ownerPath: 'package.json' }],
      lockfile: { state: 'supported', path: 'bun.lock', evidence: [] },
      manager: { name: 'bun', state: 'selected' },
    },
  ],
} as unknown as ApmStatusResult;

describe('buildPlanResolutionRequests in maximal mode', () => {
  test('re-resolves a root without any changed direct declaration', () => {
    const maximal = normalizePlanPolicy({ dependencyUpdates: 'maximal' });
    const conservative = normalizePlanPolicy(undefined);

    expect(buildPlanResolutionRequests(status, maximal, []).requests).toMatchObject([
      { freshResolution: true },
    ]);
    expect(buildPlanResolutionRequests(status, conservative, []).requests).toEqual([]);
  });
});
