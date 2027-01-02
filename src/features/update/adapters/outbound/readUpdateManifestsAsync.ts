import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { isRecord } from '@ankhorage/utility/object';

import type {
  ApmUpdateDeclaration,
  ApmUpdateManifest,
} from '../../../../types/update-repository.js';
import { inspectApmProjectAsync } from '../../../status/adapters/outbound/inspectApmProjectAsync.js';
import { listPublishedManifestPaths } from '../../domain/listPublishedManifestPaths.js';

const SECTIONS = [
  ['dependencies', 'dependency'],
  ['devDependencies', 'development'],
  ['optionalDependencies', 'optional'],
  ['peerDependencies', 'peer'],
] as const;

/*** Read the direct declarations of every package manifest detected in the repository. */
export async function readUpdateManifestsAsync(
  rootPath: string,
): Promise<readonly ApmUpdateManifest[]> {
  const inspection = await inspectApmProjectAsync(rootPath);
  const publishedPaths = listPublishedManifestPaths(inspection);
  return Promise.all(
    inspection.packages.map(async ({ manifestPath }) => {
      const relativePath = path.relative(rootPath, path.resolve(rootPath, manifestPath));
      const manifest: unknown = JSON.parse(
        await readFile(path.join(rootPath, relativePath), 'utf8'),
      );
      if (!isRecord(manifest)) throw new Error(`Invalid package manifest: ${relativePath}`);
      return {
        manifestPath: relativePath,
        isPrivate: manifest.private === true || !publishedPaths.has(relativePath),
        ...(typeof manifest.name === 'string' ? { name: manifest.name } : {}),
        ...(typeof manifest.version === 'string' ? { version: manifest.version } : {}),
        declarations: toManifestDeclarations(new Map(Object.entries(manifest))),
      };
    }),
  );
}

/*** Collect the declarations of every supported manifest section. */
function toManifestDeclarations(
  manifest: ReadonlyMap<string, unknown>,
): readonly ApmUpdateDeclaration[] {
  return SECTIONS.flatMap(([section, kind]) => toDeclarations(manifest.get(section), kind));
}

/*** Keep the string-valued declarations of one manifest section. */
function toDeclarations(
  section: unknown,
  kind: ApmUpdateDeclaration['kind'],
): readonly ApmUpdateDeclaration[] {
  if (!isRecord(section)) return [];
  return Object.entries(section).flatMap(([name, range]) =>
    typeof range === 'string' ? [{ kind, name, range }] : [],
  );
}
