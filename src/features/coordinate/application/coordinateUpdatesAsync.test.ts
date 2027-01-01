import { describe, expect, test } from 'bun:test';

import type {
  ApmCoordinatedRepository,
  ApmCoordinateUpdatesPorts,
  ApmPullState,
} from '../../../types/coordinate-updates.js';

import { coordinateUpdatesAsync } from './coordinateUpdatesAsync.js';

describe('coordinateUpdatesAsync', () => {
  test('updates in dependency order, grouped, and waits for each release', async () => {
    const world = fakeWorld(
      new Map([
        ['base', []],
        ['left', ['base']],
        ['right', ['base']],
        ['top', ['left', 'right']],
      ]),
    );

    const result = await coordinateUpdatesAsync(input(world), world.ports);

    expect(result.blocked).toEqual([]);
    expect(world.events).toEqual([
      'publish left',
      'publish right',
      'merge left',
      'merge right',
      'release left',
      'release right',
      'publish top',
      'merge top',
      'release top',
    ]);
  });

  test('blocks only the consumers of a repository with failing CI', async () => {
    const world = fakeWorld(
      new Map([
        ['base', []],
        ['broken', ['base']],
        ['consumer', ['broken']],
        ['other', ['base']],
      ]),
      { failing: ['broken'] },
    );

    const result = await coordinateUpdatesAsync(input(world), world.ports);

    expect(result.completed.map(({ repository }) => repository)).toEqual(['owner/other']);
    expect(result.blocked).toEqual([
      { repository: 'owner/broken', reason: '#1: CI failed: validate.' },
    ]);
    expect(world.events).not.toContain('publish consumer');
  });

  test('does nothing when every repository is current', async () => {
    const world = fakeWorld(new Map([['base', []]]));

    const result = await coordinateUpdatesAsync(input(world), world.ports);

    expect(result).toEqual({ completed: [], blocked: [] });
    expect(world.events).toEqual([]);
  });
});

describe('coordinateUpdatesAsync release waiting', () => {
  test('waits for a release already in flight instead of proposing a duplicate', async () => {
    const world = fakeWorld(
      new Map([
        ['base', []],
        ['left', ['base']],
      ]),
      { inFlight: ['base'] },
    );

    const result = await coordinateUpdatesAsync(input(world), world.ports);

    expect(result.blocked).toEqual([]);
    expect(world.events).toEqual(['release base', 'publish left', 'merge left', 'release left']);
  });

  test('reports a release which never appears and holds its consumers back', async () => {
    const world = fakeWorld(
      new Map([
        ['base', []],
        ['left', ['base']],
      ]),
      { inFlight: ['base'], stuck: ['base'] },
    );

    const result = await coordinateUpdatesAsync(input(world), world.ports);

    expect(result.completed).toEqual([]);
    expect(result.blocked).toEqual([
      {
        repository: 'owner/base',
        reason: 'Timed out waiting for the npm release of @ankhorage/base.',
      },
    ]);
    expect(world.events).toEqual([]);
  });
});

type Graph = ReadonlyMap<string, readonly string[]>;

interface WorldOptions {
  readonly failing?: readonly string[];
  readonly inFlight?: readonly string[];
  readonly stuck?: readonly string[];
}

/*** Select every fixture repository. */
function input({ names }: { readonly names: readonly string[] }) {
  return {
    repositories: names.map((name) => `owner/${name}`),
    selector: { kind: 'ankhorage' } as const,
  };
}

/*** Simulate repositories, CI and the registry; every package name equals its repository name. */
function fakeWorld(graph: Graph, options: WorldOptions = {}) {
  const world = createWorld(graph, options);
  return { events: world.events, names: [...graph.keys()], ports: createPorts(world, options) };
}

/*** Start with `base` already released once, unless that release is still in flight. */
function createWorld(graph: Graph, options: WorldOptions) {
  const versions = new Map([...graph.keys()].map((name) => [name, 1]));
  const inFlight = new Set(options.inFlight);
  if (graph.size > 1 && inFlight.size === 0) versions.set('base', 2);
  return {
    graph,
    versions,
    inFlight,
    declared: new Map(
      [...graph].flatMap(([name, deps]) =>
        deps.map((dep) => [`${name} ${dep}`, 1] as [string, number]),
      ),
    ),
    observed: new Set<string>(),
    events: [] as string[],
  };
}

type World = ReturnType<typeof createWorld>;

/*** Serve the coordinator ports from the simulated world. */
function createPorts(world: World, options: WorldOptions): ApmCoordinateUpdatesPorts {
  const { declared, events, graph, inFlight, observed, versions } = world;
  return {
    readRepositoryAsync: (repository) => {
      const name = short(repository);
      const isStuck = options.stuck?.includes(name) === true;
      // A pending release is published after it has been observed once.
      if (inFlight.has(name) && observed.has(name) && !isStuck) {
        inFlight.delete(name);
        versions.set(name, 2);
        events.push(`release ${name}`);
      }
      const state = readFixture(world, repository);
      if (inFlight.has(name)) observed.add(name);
      return Promise.resolve(state);
    },
    readPublishedVersionsAsync: () =>
      Promise.resolve(
        Object.fromEntries(
          [...versions].map(([name, major]) => [`@ankhorage/${name}`, `${major}.0.0`]),
        ),
      ),
    publishCandidateAsync: ({ repository }) => {
      events.push(`publish ${short(repository)}`);
      return Promise.resolve({ headSha: 'head', number: 1, repository });
    },
    readPullAsync: ({ repository }) =>
      Promise.resolve(pullState(options.failing?.includes(short(repository)) === true)),
    mergePullAsync: ({ repository }) => {
      const name = short(repository);
      for (const dep of graph.get(name) ?? []) {
        declared.set(`${name} ${dep}`, versions.get(dep) ?? 1);
      }
      events.push(`merge ${name}`);
      inFlight.add(name);
      observed.add(name);
      return Promise.resolve();
    },
    waitAsync: () => Promise.resolve(),
  };
}

/*** Describe the current default branch of one fixture repository. */
function readFixture(world: World, repository: string): ApmCoordinatedRepository {
  const { declared, graph, inFlight, versions } = world;
  const name = short(repository);
  const deps = graph.get(name) ?? [];
  const stale = deps.filter(
    (dep) => (declared.get(`${name} ${dep}`) ?? 0) < (versions.get(dep) ?? 0),
  );
  return {
    repository,
    revision: 'revision',
    packages: [
      {
        repository,
        name: `@ankhorage/${name}`,
        isPrivate: false,
        manifestPath: 'package.json',
        declarations: deps.map((dep) => ({
          kind: 'dependency' as const,
          name: `@ankhorage/${dep}`,
          range: `^${declared.get(`${name} ${dep}`) ?? 1}.0.0`,
        })),
      },
    ],
    edits: stale.map((dep) => ({
      kind: 'dependency' as const,
      manifestPath: 'package.json',
      name: `@ankhorage/${dep}`,
      range: '^1.0.0',
      targetRange: `^${versions.get(dep) ?? 0}.0.0`,
    })),
    releases: stale.length > 0 ? [`@ankhorage/${name}`] : [],
    unreleased: inFlight.has(name) ? [`@ankhorage/${name}`] : [],
  };
}

/*** Drop the fixture owner from one repository identity. */
function short(repository: string): string {
  return repository.slice('owner/'.length);
}

/*** Describe a mergeable head whose validation either passed or failed. */
function pullState(failed: boolean): ApmPullState {
  return {
    merged: false,
    open: true,
    draft: false,
    sameRepository: true,
    headSha: 'head',
    mergeable: true,
    checks: [
      {
        id: 1,
        app: 'github-actions',
        name: 'validate',
        status: 'completed',
        conclusion: failed ? 'failure' : 'success',
      },
    ],
    statuses: [],
    changesRequested: false,
    unresolvedThreads: false,
  };
}
