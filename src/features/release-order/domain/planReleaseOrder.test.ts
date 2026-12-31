import { describe, expect, test } from 'bun:test';

import type { ApmReleaseOrder, ApmReleasePackage } from '../../../types/release-order.js';
import type { ApmUpdateDeclaration } from '../../../types/update-repository.js';

import { planReleaseOrder } from './planReleaseOrder.js';

const VERSIONS = {
  '@ankhorage/base': '2.0.0',
  '@ankhorage/left': '1.0.0',
  '@ankhorage/right': '1.0.0',
  '@ankhorage/tool': '1.0.0',
  '@ankhorage/top': '1.0.0',
};

describe('planReleaseOrder', () => {
  test('orders a diamond bottom-up with parallel middle nodes and one grouped consumer', () => {
    const order = planReleaseOrder({
      publishedVersions: VERSIONS,
      upstream: ['@ankhorage/base'],
      packages: [
        pkg('top', runtime('left', '^1.0.0'), runtime('right', '^1.0.0')),
        pkg('right', runtime('base', '^1.0.0')),
        pkg('left', ['dependency', 'alias', 'npm:@ankhorage/base@^1.0.0']),
        pkg('base'),
      ],
    });

    expect(waves(order)).toEqual([['left', 'right'], ['top']]);
    expect(order.waves[1]?.[0]?.dependencies).toEqual(['@ankhorage/left', '@ankhorage/right']);
    expect(order.waves[1]?.[0]?.releases).toEqual(['@ankhorage/top']);
  });

  test('does not release for development edges or invent cycles from them', () => {
    const order = planReleaseOrder({
      publishedVersions: VERSIONS,
      packages: [
        pkg('tool', runtime('base', '^1.0.0')),
        pkg('base', runtime('right', '^0.9.0'), ['development', '@ankhorage/tool', '^1.0.0']),
        pkg('left', ['development', '@ankhorage/tool', '^1.0.0']),
      ],
    });

    expect(order.blocked).toEqual([]);
    expect(waves(order)).toEqual([['base'], ['tool'], ['left']]);
    expect(order.waves.flat().map(({ releases }) => releases.length)).toEqual([1, 1, 0]);
  });
});

describe('planReleaseOrder boundaries', () => {
  test('is a no-op for current declarations', () => {
    const order = planReleaseOrder({
      publishedVersions: VERSIONS,
      packages: [pkg('left', runtime('base', '^2.0.0')), pkg('base')],
    });

    expect(order).toEqual({ waves: [], blocked: [] });
  });

  test('reports cycles and unpublished dependencies while other branches proceed', () => {
    const order = planReleaseOrder({
      publishedVersions: VERSIONS,
      packages: [
        pkg('left', runtime('right', '^0.9.0')),
        pkg('right', runtime('left', '^0.9.0')),
        pkg('top', runtime('left', '^0.9.0')),
        pkg('tool', runtime('missing', '^1.0.0')),
        pkg('free', runtime('base', '^1.0.0')),
      ],
    });

    expect(waves(order)).toEqual([['free']]);
    expect(order.blocked.map(({ repository, reason }) => `${repository} ${reason}`)).toEqual([
      'ankhorage/left cycle',
      'ankhorage/right cycle',
      'ankhorage/tool unavailable-version',
      'ankhorage/top upstream-blocked',
    ]);
  });
});

/*** Build one public fixture package in its own repository. */
function pkg(
  name: string,
  ...declarations: readonly (readonly [ApmUpdateDeclaration['kind'], string, string])[]
): ApmReleasePackage {
  return {
    repository: `ankhorage/${name}`,
    name: `@ankhorage/${name}`,
    manifestPath: 'package.json',
    isPrivate: false,
    declarations: declarations.map(([kind, dependency, range]) => ({
      kind,
      name: dependency,
      range,
    })),
  };
}

/*** Declare one runtime dependency on a fixture package. */
function runtime(name: string, range: string) {
  return ['dependency', `@ankhorage/${name}`, range] as const;
}

/*** Reduce a plan to the repository names of each wave. */
function waves(order: ApmReleaseOrder): readonly (readonly string[])[] {
  return order.waves.map((wave) =>
    wave.map(({ repository }) => repository.replace('ankhorage/', '')),
  );
}
