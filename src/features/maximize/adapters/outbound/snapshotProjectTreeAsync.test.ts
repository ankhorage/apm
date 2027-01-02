import { describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { pathExists } from '@ankhorage/utility/node/fs';

import { snapshotProjectTreeAsync } from './snapshotProjectTreeAsync.js';

describe('snapshotProjectTreeAsync', () => {
  test('restores changed and deleted files and removes created ones', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'apm-snapshot-test-'));
    await mkdir(path.join(root, '.github'));
    await writeFile(path.join(root, 'package.json'), 'before');
    await writeFile(path.join(root, '.github', 'ci.yml'), 'workflow');
    const snapshot = await snapshotProjectTreeAsync(root);

    await writeFile(path.join(root, 'package.json'), 'after');
    await rm(path.join(root, '.github'), { recursive: true });
    await writeFile(path.join(root, 'AGENTS.md'), 'created');
    await snapshot.restoreAsync();

    expect(await readFile(path.join(root, 'package.json'), 'utf8')).toBe('before');
    expect(await readFile(path.join(root, '.github', 'ci.yml'), 'utf8')).toBe('workflow');
    expect(await pathExists(path.join(root, 'AGENTS.md'))).toBe(false);
    await snapshot.disposeAsync();
    await rm(root, { recursive: true, force: true });
  });
});
