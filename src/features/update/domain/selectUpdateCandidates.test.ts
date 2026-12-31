import { describe, expect, test } from 'bun:test';

import type { ApmUpdateManifest } from '../../../types/update-repository.js';

import { rewriteDeclaredRange } from './rewriteDeclaredRange.js';
import { selectUpdateCandidates } from './selectUpdateCandidates.js';

const MANIFEST: ApmUpdateManifest = {
  manifestPath: 'package.json',
  isPrivate: false,
  name: '@ankhorage/studio',
  declarations: [
    { kind: 'dependency', name: 'typescript', range: '~6.0.0' },
    { kind: 'dependency', name: 'expo-router', range: '~5.1.0' },
    { kind: 'dependency', name: 'react-native', range: '0.81.4' },
    { kind: 'development', name: '@types/bun', range: '^1.4.5' },
    { kind: 'dependency', name: 'contracts', range: 'npm:@ankhorage/contracts@^2.0.0' },
    { kind: 'dependency', name: 'local', range: 'workspace:*' },
  ],
};

describe('selectUpdateCandidates', () => {
  test('caps external packages by the canonical policy', () => {
    const candidates = selectUpdateCandidates('ankhorage/app', [MANIFEST], { kind: 'external' });

    expect(candidates.map(({ name, allowed }) => `${name} ${allowed}`)).toEqual([
      'typescript <7.0.0',
      'expo-router <6.0.0',
      'react-native <0.82.0',
    ]);
  });

  test('leaves Studio platform packages to their owner rollout', () => {
    expect(selectUpdateCandidates('ankhorage/studio', [MANIFEST], { kind: 'external' })).toEqual(
      [],
    );
  });

  test('selects npm aliases by registry name and rewrites only the range', () => {
    const [alias] = selectUpdateCandidates('ankhorage/app', [MANIFEST], { kind: 'ankhorage' });

    expect(alias?.packageName).toBe('@ankhorage/contracts');
    expect(alias && rewriteDeclaredRange(alias, '3.0.0')).toBe('npm:@ankhorage/contracts@^3.0.0');
    expect(alias && rewriteDeclaredRange(alias, '1.0.0')).toBe(alias?.range);
  });
});
