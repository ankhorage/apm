import { describe, expect, test } from 'bun:test';

import type { ApmResolutionDeclaration } from '../../../types/resolution.js';

import { buildResolutionVariable } from './buildResolutionVariable.js';

const declaration = (name: string, range: string, lockedVersion?: string) =>
  ({
    kind: 'dependency',
    manifestPath: 'package.json',
    name,
    packageName: name,
    range,
    versionRange: range,
    ...(lockedVersion === undefined ? {} : { lockedVersion }),
  }) satisfies ApmResolutionDeclaration;

const published = (...versions: string[]) => ({
  latestVersion: versions[0] ?? '0.0.0',
  versions: versions.map((version) => ({ version, peers: {} })),
});

const build = (name: string, range: string, versions: string[], lockedVersion?: string) =>
  buildResolutionVariable({
    name,
    declarations: [declaration(name, range, lockedVersion)],
    published: published(...versions),
    environment: { nodeVersion: '24.0.0', expoRanges: { react: '19.1.0' } },
    policy: { latestAnkhorage: true },
    excluded: new Set(),
  });

describe('buildResolutionVariable', () => {
  test('admits only the latest release of a mandatory Ankhorage package', () => {
    const result = build('@ankhorage/zora', '^1.0.0', ['3.0.0', '2.0.0', '1.0.0']);

    expect(result).toMatchObject({ versions: [{ version: '3.0.0' }] });
  });

  test('crosses the declared range but never drops below the locked version', () => {
    const result = build('semver', '^1.0.0', ['3.0.0', '2.0.0', '1.5.0', '1.0.0'], '1.5.0');

    expect(result).toMatchObject({
      versions: [{ version: '3.0.0' }, { version: '2.0.0' }, { version: '1.5.0' }],
    });
  });

  test('reports a conflict instead of downgrading into the Expo range', () => {
    const result = build('react', '^19.2.0', ['19.2.0', '19.1.0']);

    expect(result).toMatchObject({ code: 'unsatisfiable' });
  });

  test('keeps owner-managed toolchain packages at their current version', () => {
    const result = build('@types/bun', '^1.4.5', ['1.5.0', '1.4.5'], '1.4.5');

    expect(result).toMatchObject({ fixed: true, versions: [{ version: '1.4.5' }] });
  });
});
