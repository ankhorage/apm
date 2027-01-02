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
  manifestPaths: ['package.json'],
  versions,
});

describe('solveJointVersions', () => {
  test('lowers an external package instead of an Ankhorage package', () => {
    const result = solveJointVersions([
      variable('react', version('20.0.0'), version('19.1.0')),
      variable('@ankhorage/zora', version('2.0.0', { react: '^19.0.0' })),
    ]);

    expect([...result.versions.values()]).toEqual(['2.0.0', '19.1.0']);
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

  test('tolerates only violations which already exist when asked to', () => {
    const current = version('1.0.0', { react: '^18.0.0' });
    const variables = [
      { ...variable('widget', current), current },
      { ...variable('react', version('20.0.0')), current: version('19.0.0') },
    ];

    expect(solveJointVersions(variables).conflicts).toHaveLength(1);
    expect(solveJointVersions(variables, undefined, true).conflicts).toEqual([]);
  });

  test('never presents an exhausted search as a solution', () => {
    const result = solveJointVersions([variable('a', version('1.0.0'))], 0);

    expect(result.conflicts[0]?.code).toBe('incomplete-search');
  });
});
