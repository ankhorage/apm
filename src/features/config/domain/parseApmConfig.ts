import { isRecord } from '@ankhorage/utility/object';

import type { ApmConfig } from '../../../types/apm-config.js';

const REPOSITORY_IDENTITY = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/u;

/*** Parse the shared APM configuration JSON and reject anything except repository identities. */
export function parseApmConfig(text: string): ApmConfig {
  const value: unknown = JSON.parse(text);
  if (!isRecord(value) || Object.keys(value).some((key) => key !== 'repositories')) {
    throw new Error('APM configuration must be an object containing only "repositories".');
  }
  const { repositories } = value;
  if (!Array.isArray(repositories) || !repositories.every(isRepositoryIdentity)) {
    throw new Error('APM configuration "repositories" must be a list of "owner/repository" names.');
  }
  return { repositories };
}

/*** Narrow one JSON value to an "owner/repository" identity. */
function isRepositoryIdentity(value: unknown): value is string {
  return typeof value === 'string' && REPOSITORY_IDENTITY.test(value);
}
