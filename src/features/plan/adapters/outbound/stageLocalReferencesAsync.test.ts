import { describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { pathExists } from '@ankhorage/utility/node/fs';

import { stageLocalReferencesAsync } from './stageLocalReferencesAsync.js';

describe('stageLocalReferencesAsync', () => {
  test('stages patches and nested file dependencies inside the root only', async () => {
    const base = await mkdtemp(path.join(tmpdir(), 'apm-reference-test-'));
    const source = path.join(base, 'project');
    const stage = path.join(base, 'stage');
    await writeAsync(source, 'package.json', {
      patchedDependencies: { 'semver@7.0.0': 'patches/semver.patch' },
      dependencies: { local: 'file:./vendor/local', outside: 'file:../outside' },
    });
    await writeAsync(source, 'patches/semver.patch', 'patch');
    await writeAsync(source, 'vendor/local/package.json', {
      dependencies: { nested: 'file:../nested.tgz' },
    });
    await writeAsync(source, 'vendor/local/node_modules/skip/index.js', 'skip');
    await writeAsync(source, 'vendor/nested.tgz', 'tarball');
    await writeAsync(base, 'outside/package.json', {});

    await stageLocalReferencesAsync(source, stage, ['package.json']);

    expect(await readFile(path.join(stage, 'patches/semver.patch'), 'utf8')).toBe('"patch"');
    expect(await pathExists(path.join(stage, 'vendor/local/package.json'))).toBe(true);
    expect(await pathExists(path.join(stage, 'vendor/nested.tgz'))).toBe(true);
    expect(await pathExists(path.join(stage, 'vendor/local/node_modules'))).toBe(false);
    expect(await pathExists(path.join(stage, 'outside'))).toBe(false);
    await rm(base, { recursive: true, force: true });
  });
});

/*** Write one JSON fixture file below a directory. */
async function writeAsync(root: string, file: string, content: unknown): Promise<void> {
  await mkdir(path.dirname(path.join(root, file)), { recursive: true });
  await writeFile(path.join(root, file), JSON.stringify(content), 'utf8');
}
