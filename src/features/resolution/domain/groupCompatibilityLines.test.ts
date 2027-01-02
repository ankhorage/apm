import { describe, expect, test } from 'bun:test';

import { groupCompatibilityLines } from './groupCompatibilityLines.js';

const declaration = (manifestPath: string, versionRange: string) =>
  ({
    kind: 'dependency',
    manifestPath,
    name: 'react-native',
    packageName: 'react-native',
    range: versionRange,
    versionRange,
  }) as const;

describe('groupCompatibilityLines', () => {
  test('keeps workspaces on different React Native minors apart', () => {
    const lines = groupCompatibilityLines(
      [declaration('a/package.json', '0.81.0'), declaration('b/package.json', '0.82.0')],
      '',
    );

    expect(lines.map(({ line }) => line)).toEqual(['<0.82.0', '<0.83.0']);
  });
});
