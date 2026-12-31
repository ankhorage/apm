import { describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { ApmChecklist, ApmConfigPorts } from '../../../types/apm-config.js';
import { readApmConfigAsync } from '../adapters/outbound/readApmConfigAsync.js';
import { writeApmConfigAsync } from '../adapters/outbound/writeApmConfigAsync.js';

import { configureAsync } from './configureAsync.js';

describe('configureAsync', () => {
  test('persists a selection, reloads it preselected and keeps other owners', async () => {
    const home = await mkdtemp(path.join(tmpdir(), 'apm-config-'));
    const configPath = path.join(home, '.ankh', 'apm.config.json');
    const seen: ApmChecklist[] = [];
    const ports = (owner: string, selected: readonly string[]): ApmConfigPorts => ({
      readConfigAsync: () => readApmConfigAsync(configPath),
      writeConfigAsync: (config) => writeApmConfigAsync(config, configPath),
      askOwnerAsync: () => Promise.resolve(owner),
      listRepositoriesAsync: () =>
        Promise.resolve({ owner, repositories: [`${owner}/one`, `${owner}/two`] }),
      selectRepositoriesAsync: (checklist) => {
        seen.push(checklist);
        return Promise.resolve(selected);
      },
    });

    try {
      await configureAsync(ports('ankhorage', ['ankhorage/two']));
      await configureAsync(ports('other', ['other/one']));
      await configureAsync(ports('ankhorage', ['ankhorage/one']));

      expect([...(seen.at(-1)?.selected ?? [])]).toEqual(['ankhorage/two']);
      expect(JSON.parse(await readFile(configPath, 'utf8'))).toEqual({
        repositories: ['ankhorage/one', 'other/one'],
      });
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  });

  test('writes nothing when the selection is cancelled', async () => {
    const writes: unknown[] = [];
    const result = await configureAsync({
      readConfigAsync: () => Promise.resolve({ repositories: [] }),
      writeConfigAsync: (config) => Promise.resolve(void writes.push(config)),
      askOwnerAsync: () => Promise.resolve('ankhorage'),
      listRepositoriesAsync: (owner) => Promise.resolve({ owner, repositories: ['ankhorage/one'] }),
      selectRepositoriesAsync: () => Promise.resolve(undefined),
    });

    expect(result).toEqual({ status: 'cancelled' });
    expect(writes).toEqual([]);
  });
});
