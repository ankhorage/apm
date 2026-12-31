import { expect, test } from 'bun:test';

import { parseApmConfig } from './parseApmConfig.js';

test('accepts repository identities and rejects any other content', () => {
  expect(parseApmConfig('{"repositories":["ankhorage/apm"]}')).toEqual({
    repositories: ['ankhorage/apm'],
  });
  expect(() => parseApmConfig('{"repositories":["apm"]}')).toThrow('owner/repository');
  expect(() => parseApmConfig('{"repositories":[],"token":"x"}')).toThrow('only "repositories"');
});
