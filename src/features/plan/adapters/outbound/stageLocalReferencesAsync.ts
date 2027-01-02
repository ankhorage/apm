import { cp, lstat, realpath } from 'node:fs/promises';
import path from 'node:path';

import { isMissingPathError } from '@ankhorage/utility/node/fs';
import { isRecord } from '@ankhorage/utility/object';

import { readOptionalTextAsync } from '../../utils/readOptionalTextAsync.js';

const MANIFEST_SECTIONS: ReadonlySet<string> = new Set([
  'dependencies',
  'devDependencies',
  'optionalDependencies',
  'peerDependencies',
  'overrides',
  'resolutions',
]);

/***
 * Copy the patch files and `file:` dependencies which staged manifests reference.
 *
 * Only targets inside the install root are copied, links are never followed out of it, and the
 * `file:` references of a copied package are staged too. A reference which is missing or outside is
 * left to the native resolver to report.
 */
export async function stageLocalReferencesAsync(
  sourceRoot: string,
  stageRoot: string,
  manifestPaths: readonly string[],
  seen: ReadonlySet<string> = new Set(),
): Promise<void> {
  const root = path.resolve(sourceRoot);
  const referenced = await Promise.all(
    manifestPaths.map((manifestPath) => readReferencesAsync(root, manifestPath)),
  );
  const fresh = [...new Set(referenced.flat())].filter((reference) => !seen.has(reference));
  if (fresh.length === 0) return;
  const copied = await Promise.all(
    fresh.map((reference) => copyReferenceAsync(root, stageRoot, reference)),
  );
  await stageLocalReferencesAsync(
    root,
    stageRoot,
    copied.filter((manifestPath) => manifestPath !== undefined),
    new Set([...seen, ...fresh]),
  );
}

/*** List the install-root-relative paths one manifest points at. */
async function readReferencesAsync(root: string, manifestPath: string): Promise<readonly string[]> {
  const content = await readOptionalTextAsync(path.join(root, manifestPath));
  if (content === undefined) return [];
  const manifest: unknown = JSON.parse(content);
  if (!isRecord(manifest)) return [];
  const owner = path.dirname(path.join(root, manifestPath));
  const pnpm = isRecord(manifest.pnpm) ? manifest.pnpm : {};
  const patches = [manifest.patchedDependencies, pnpm.patchedDependencies].flatMap(listStrings);
  const sections = Object.entries(manifest).flatMap(([name, value]) =>
    MANIFEST_SECTIONS.has(name) ? [value] : [],
  );
  const local = [...sections, pnpm.overrides]
    .flatMap(listStrings)
    .filter((value) => value.startsWith('file:'))
    .map((value) => value.slice('file:'.length).replace(/^\/\/(?=\/)/u, ''));
  return [...patches, ...local].flatMap((reference) => {
    const relative = path.relative(root, path.resolve(owner, reference));
    return isInside(relative) ? [relative] : [];
  });
}

/*** Copy one referenced file or package and name its manifest when it has one. */
async function copyReferenceAsync(
  root: string,
  stageRoot: string,
  reference: string,
): Promise<string | undefined> {
  const source = path.join(root, reference);
  try {
    if (!isInside(path.relative(await realpath(root), await realpath(source)))) return undefined;
    const isDirectory = (await lstat(source)).isDirectory();
    await cp(source, path.join(stageRoot, reference), {
      dereference: !isDirectory,
      recursive: isDirectory,
      // Staged manifests are already present and may carry reviewed target ranges.
      force: false,
      filter: async (entry) =>
        path.basename(entry) !== 'node_modules' &&
        (entry === source || !(await lstat(entry)).isSymbolicLink()),
    });
    return isDirectory ? path.join(reference, 'package.json') : undefined;
  } catch (error) {
    if (isMissingPathError(error)) return undefined;
    throw error;
  }
}

/*** Accept only proper descendants of a directory. */
function isInside(relative: string): boolean {
  const [first] = relative.split(path.sep);
  return relative !== '' && first !== '..' && !path.isAbsolute(relative);
}

/*** Collect every string value of a possibly nested manifest section. */
function listStrings(value: unknown): readonly string[] {
  if (typeof value === 'string') return [value];
  return isRecord(value) ? Object.values(value).flatMap(listStrings) : [];
}
