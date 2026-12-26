import { expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { statusProjectAsync } from './statusProjectAsync.js';

test('keeps dependency evidence complete beside a large Ankhorage app manifest', async () => {
  const rootPath = await mkdtemp(join(tmpdir(), 'apm-ankh-manifest-'));
  try {
    await writeFile(
      join(rootPath, 'package.json'),
      JSON.stringify({ name: 'app', packageManager: 'bun@1.4.5' }),
    );
    await writeFile(
      join(rootPath, 'bun.lock'),
      JSON.stringify({ lockfileVersion: 1, workspaces: { '': { name: 'app' } }, packages: {} }),
    );
    await writeFile(join(rootPath, 'ankh.config.json'), ' '.repeat(1_048_576));

    const result = await statusProjectAsync({
      rootPath,
      availability: 'offline',
      hostPackages: [],
    });

    expect(result.complete).toBe(true);
    expect(result.installRoots.map(({ manager }) => manager.name)).toEqual(['bun']);
  } finally {
    await rm(rootPath, { recursive: true, force: true });
  }
});
