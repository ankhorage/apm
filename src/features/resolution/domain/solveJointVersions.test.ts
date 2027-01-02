import { describe, expect, test } from 'bun:test';

import type { ApmResolutionVariable, ApmResolutionVersion } from '../../../types/resolution.js';

import { solveJointVersions } from './solveJointVersions.js';

const version = (value: string, peers: Record<string, string> = {}): ApmResolutionVersion => ({
  version: value,
  peers: Object.fromEntries(
    Object.entries(peers).map(([name, range]) => [name, { range, optional: false }]),
  ),
});
const variable = (name: string, ...versions: ApmResolutionVersion[]): ApmResolutionVariable => ({
  name,
  fixed: false,
  versions,
});

describe('solveJointVersions', () => {
  test('lowers an external package instead of an Ankhorage package', () => {
    const result = solveJointVersions([
      variable('react', version('20.0.0'), version('19.1.0')),
      variable('@ankhorage/zora', version('2.0.0', { react: '^19.0.0' })),
    ]);

    expect([...result.versions]).toEqual([
      ['@ankhorage/zora', '2.0.0'],
      ['react', '19.1.0'],
    ]);
  });

  test('reports an unsatisfiable combination with its requirement', () => {
    const result = solveJointVersions([
      variable('react', version('20.0.0')),
      variable('widget', version('1.0.0', { react: '^19.0.0' })),
    ]);

    expect(result.versions.size).toBe(0);
    expect(result.conflicts[0]?.code).toBe('unsatisfiable');
    expect(result.conflicts[0]?.evidence.join(' ')).toContain('^19.0.0');
  });

  test('never presents an exhausted search as a solution', () => {
    const result = solveJointVersions([variable('a', version('1.0.0'))], 0);

    expect(result.conflicts[0]?.code).toBe('incomplete-search');
  });
});
