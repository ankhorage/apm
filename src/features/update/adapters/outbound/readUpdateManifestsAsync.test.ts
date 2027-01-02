import { afterEach, describe, expect, it } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { readUpdateManifestsAsync } from './readUpdateManifestsAsync.js';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

/*** Create a temporary repository holding the given package manifests. */
async function createRepositoryAsync(
  manifests: Readonly<Record<string, Readonly<Record<string, unknown>>>>,
): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), 'apm-manifests-'));
  roots.push(root);
  await Promise.all(
    Object.entries(manifests).map(async ([manifestPath, manifest]) => {
      await mkdir(path.dirname(path.join(root, manifestPath)), { recursive: true });
      await writeFile(path.join(root, manifestPath), JSON.stringify(manifest));
    }),
  );
  return root;
}

describe('readUpdateManifestsAsync', () => {
  it('treats only the root package and its workspaces as publishable', async () => {
    const root = await createRepositoryAsync({
      'package.json': { name: '@scope/root', version: '1.0.0', workspaces: ['packages/*'] },
      'packages/member/package.json': { name: '@scope/member', version: '1.0.0' },
      'packages/internal/package.json': { name: '@scope/internal', private: true },
      'examples/typescript/sample/package.json': { name: 'sample', version: '0.0.0' },
    });

    const manifests = await readUpdateManifestsAsync(root);

    expect(Object.fromEntries(manifests.map(({ name, isPrivate }) => [name, isPrivate]))).toEqual({
      '@scope/root': false,
      '@scope/member': false,
      '@scope/internal': true,
      sample: true,
    });
  });
});
