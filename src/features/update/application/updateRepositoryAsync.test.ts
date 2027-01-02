import { describe, expect, test } from 'bun:test';

import type {
  ApmUpdateDeclaration,
  ApmUpdateEdit,
  ApmUpdateManifest,
  ApmUpdateRepositoryPorts,
  ApmUpdateSelector,
} from '../../../types/update-repository.js';

import { updateRepositoryAsync } from './updateRepositoryAsync.js';

const TARGETS: Readonly<Record<string, string>> = {
  '@ankhorage/contracts': '3.1.0',
  '@ankhorage/devtools': '5.0.0',
  semver: '8.0.0',
};

describe('updateRepositoryAsync', () => {
  test('updates internal packages, synchronizes and releases published changes once', async () => {
    const run = fakeRepository([
      { kind: 'dependency', name: '@ankhorage/contracts', range: '^2.0.0' },
      { kind: 'peer', name: '@ankhorage/contracts', range: '^2.0.0' },
      { kind: 'development', name: '@ankhorage/devtools', range: '4.0.0' },
      { kind: 'dependency', name: 'semver', range: '^7.0.0' },
    ]);

    const result = await updateRepositoryAsync(input({ kind: 'ankhorage' }), run.ports);

    expect(result.edits.map((edit) => edit.targetRange)).toEqual([
      '^3.1.0',
      '^2.0.0 || ^3.1.0',
      '5.0.0',
    ]);
    expect(result.releasedPackages).toEqual(['@ankhorage/fixture']);
    expect(run.calls).toEqual(['fresh lockfile', 'sync true', 'changeset @ankhorage/fixture']);
  });

  test('creates no Changeset for development-only updates', async () => {
    const run = fakeRepository([{ kind: 'development', name: 'semver', range: '~7.0.0' }]);

    const result = await updateRepositoryAsync(input({ kind: 'external' }), run.ports);

    expect(result.edits.map((edit) => edit.targetRange)).toEqual(['~8.0.0']);
    expect(result.releasedPackages).toEqual([]);
    expect(run.calls).toEqual(['fresh lockfile', 'sync false']);
  });

  test('keeps a named update narrow and does not name peer-only dependencies', async () => {
    const run = fakeRepository([{ kind: 'peer', name: 'semver', range: '^7.0.0' }]);

    await updateRepositoryAsync(input({ kind: 'package', name: 'semver' }), run.ports);

    expect(run.calls.at(0)).toBe('lockfile ');
  });

  test('never adds an unrelated package', async () => {
    const run = fakeRepository([{ kind: 'dependency', name: 'semver', range: '^7.0.0' }]);

    const result = await updateRepositoryAsync(input({ kind: 'package', name: 'yaml' }), run.ports);

    expect(result.changedFiles).toEqual([]);
    expect(run.calls).toEqual([]);
  });
});

/*** Describe one update request for the fixture repository. */
function input(selector: ApmUpdateSelector) {
  return { repository: 'ankhorage/fixture', rootPath: '/fixture', selector };
}

/*** Keep one package manifest in memory and record the toolchain calls. */
function fakeRepository(declarations: readonly ApmUpdateDeclaration[]) {
  const calls: string[] = [];
  const edits: ApmUpdateEdit[] = [];
  const ports: ApmUpdateRepositoryPorts = {
    listChangedFilesAsync: () => Promise.resolve(edits.length > 0 ? ['package.json'] : []),
    readManifestsAsync: () => Promise.resolve([manifest(declarations, edits)]),
    resolveTargetsAsync: (candidates) =>
      Promise.resolve(candidates.map((candidate) => TARGETS[candidate.packageName])),
    writeEditsAsync: (changes) => Promise.resolve(void edits.push(...changes)),
    resolveLockfileAsync: () => Promise.resolve('fresh'),
    writeLockfileAsync: () => Promise.resolve(void calls.push('fresh lockfile')),
    updateLockfileAsync: (names) => Promise.resolve(void calls.push(`lockfile ${names.join(' ')}`)),
    synchronizeAsync: ({ toolchainChanged }) =>
      Promise.resolve(void calls.push(`sync ${String(toolchainChanged)}`)),
    createChangesetAsync: (names) =>
      Promise.resolve(void calls.push(`changeset ${names.join(' ')}`)),
  };
  return { calls, ports };
}

/*** Project the recorded edits onto the fixture manifest. */
function manifest(
  declarations: readonly ApmUpdateDeclaration[],
  edits: readonly ApmUpdateEdit[],
): ApmUpdateManifest {
  return {
    manifestPath: 'package.json',
    isPrivate: false,
    name: '@ankhorage/fixture',
    declarations: declarations.map((declaration) => {
      const edit = edits.find(
        ({ kind, name }) => kind === declaration.kind && name === declaration.name,
      );
      return edit === undefined ? declaration : { ...declaration, range: edit.targetRange };
    }),
  };
}
