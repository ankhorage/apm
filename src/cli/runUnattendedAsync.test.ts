import { describe, expect, test } from 'bun:test';
import path from 'node:path';

import { readApmConfigAsync } from '../features/config/adapters/outbound/readApmConfigAsync.js';
import type { updateConfiguredRepositoriesAsync } from '../features/coordinate/composition/updateConfiguredRepositoriesAsync.js';

import { runUnattendedAsync } from './runUnattendedAsync.js';

describe('runUnattendedAsync', () => {
  test('runs every scheduled selector against the given configuration', async () => {
    const calls: Parameters<typeof updateConfiguredRepositoriesAsync>[0][] = [];
    const output: string[] = [];

    const exitCode = await runUnattendedAsync(
      ['central.json'],
      context('schedule', output),
      (input) => {
        calls.push(input);
        return Promise.resolve({
          completed: [],
          blocked:
            input.selector.kind === 'ankhorage'
              ? [{ reason: 'CI failed: validate.', repository: 'ankhorage/base' }]
              : [],
        });
      },
    );

    expect(exitCode).toBe(2);
    expect(calls).toEqual([
      { accessToken: 'token', selector: { kind: 'ankhorage' }, configPath: 'central.json' },
      { accessToken: 'token', selector: { kind: 'external' }, configPath: 'central.json' },
    ]);
    expect(output.join('')).toContain('ankhorage/base: blocked, CI failed: validate.');
  });

  test('keeps a valid central configuration', async () => {
    const config = await readApmConfigAsync(path.join(import.meta.dir, '../../apm.config.json'));

    expect(config.repositories.length).toBeGreaterThan(0);
    expect(new Set(config.repositories).size).toBe(config.repositories.length);
  });
});

/*** Capture the output of one triggered run with a fixed token. */
function context(eventName: string, output: string[]) {
  return {
    cwd: process.cwd(),
    env: { GITHUB_EVENT_NAME: eventName, GH_TOKEN: 'token' },
    writeStdout: (text: string) => {
      output.push(text);
    },
    writeStderr: (text: string) => {
      output.push(text);
    },
  };
}
