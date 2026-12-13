import path from 'node:path';

import { describe, expect, it } from 'bun:test';

import { parseProjectCommandArguments } from './parseProjectCommandArguments.js';

const USAGE = 'Usage: apm status [directory] [--json] [--offline]';

describe('parseProjectCommandArguments', () => {
  it('defaults to the working directory with refreshed availability', () => {
    expect(parseProjectCommandArguments([], '/work', USAGE)).toEqual({
      json: false,
      rootPath: path.resolve('/work'),
      availability: 'refresh',
    });
  });

  it('resolves the directory and reads the json and offline flags', () => {
    expect(parseProjectCommandArguments(['--json', 'app', '--offline'], '/work', USAGE)).toEqual({
      json: true,
      rootPath: path.resolve('/work', 'app'),
      availability: 'offline',
    });
  });

  it('rejects unknown flags and extra positionals with the supplied usage', () => {
    expect(() => parseProjectCommandArguments(['--nope'], '/work', USAGE)).toThrow(USAGE);
    expect(() => parseProjectCommandArguments(['a', 'b'], '/work', USAGE)).toThrow(USAGE);
  });
});
