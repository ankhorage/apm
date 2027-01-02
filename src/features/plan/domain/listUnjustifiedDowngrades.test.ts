import { describe, expect, test } from 'bun:test';

import type { ApmLockedPackageEvidence } from '../../../types/status.js';

import { listUnjustifiedDowngrades } from './listUnjustifiedDowngrades.js';

describe('listUnjustifiedDowngrades', () => {
  test('blocks a transitive moving back although its range accepts the previous version', () => {
    const blockers = listUnjustifiedDowngrades(graph('^1.0.0', '1.2.0'), graph('^1.0.0', '1.1.0'));

    expect(blockers.map(({ code, evidence }) => [code, evidence])).toEqual([
      ['plan.downgrade-not-allowed', ['parent requires child@^1.0.0: 1.2.0 -> 1.1.0']],
    ]);
  });

  test('accepts an older transitive which a newer parent demands', () => {
    expect(listUnjustifiedDowngrades(graph('^2.0.0', '2.0.0'), graph('^1.0.0', '1.9.0'))).toEqual(
      [],
    );
  });
});

/*** Describe one parent with one locked child. */
function graph(requested: string, version: string): readonly ApmLockedPackageEvidence[] {
  const base = { optional: false, source: 'registry' as const };
  return [
    {
      ...base,
      id: 'parent',
      name: 'parent',
      version: '1.0.0',
      dependencies: [{ name: 'child', requested, packageId: 'child' }],
    },
    { ...base, id: 'child', name: 'child', version, dependencies: [] },
  ];
}
