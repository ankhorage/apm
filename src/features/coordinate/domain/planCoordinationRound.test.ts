import { describe, expect, test } from 'bun:test';

import type { ApmCoordinatedRepository } from '../../../types/coordinate-updates.js';

import { planCoordinationRound } from './planCoordinationRound.js';

describe('planCoordinationRound', () => {
  test('holds a consumer with its own update until an externally updated provider released', () => {
    const round = planCoordinationRound({
      failed: new Set(),
      publishedVersions: { '@ankhorage/base': '1.0.0', '@ankhorage/top': '1.0.0' },
      repositories: [repository('top', 'base'), repository('base')],
    });

    expect(round.ready.map(({ repository: name }) => name)).toEqual(['owner/base']);
    expect(round.blocked).toEqual([{ repository: 'owner/top', reason: 'Waits for owner/base.' }]);
  });

  test('proceeds with a lockfile-only change and ignores an unchanged repository', () => {
    const idle = { ...repository('idle'), edits: [], releases: [] };
    const round = planCoordinationRound({
      failed: new Set(),
      publishedVersions: {},
      repositories: [idle, { ...idle, repository: 'owner/locked', lockfileDigest: 'digest' }],
    });

    expect(round.ready.map(({ repository: name }) => name)).toEqual(['owner/locked']);
  });
});

/*** Describe one repository with a pending external update which requires its own release. */
function repository(name: string, provider?: string): ApmCoordinatedRepository {
  return {
    repository: `owner/${name}`,
    revision: 'revision',
    packages: [
      {
        repository: `owner/${name}`,
        name: `@ankhorage/${name}`,
        isPrivate: false,
        manifestPath: 'package.json',
        declarations:
          provider === undefined
            ? []
            : [{ kind: 'dependency', name: `@ankhorage/${provider}`, range: '^1.0.0' }],
      },
    ],
    edits: [
      {
        kind: 'dependency',
        manifestPath: 'package.json',
        name: 'semver',
        range: '^7.0.0',
        targetRange: '^8.0.0',
      },
    ],
    releases: [`@ankhorage/${name}`],
    unreleased: [],
  };
}
