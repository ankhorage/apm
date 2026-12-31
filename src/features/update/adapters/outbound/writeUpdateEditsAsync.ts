import { readFile, writeFile } from 'node:fs/promises';

import { applyEdits, modify } from 'jsonc-parser';

import { groupBy } from '@ankhorage/utility/collection';
import { resolvePathWithinRoot } from '@ankhorage/utility/node/path';

import type { ApmUpdateEdit } from '../../../../types/update-repository.js';

const SECTIONS = new Map<ApmUpdateEdit['kind'], string>([
  ['dependency', 'dependencies'],
  ['development', 'devDependencies'],
  ['optional', 'optionalDependencies'],
  ['peer', 'peerDependencies'],
  ['peer-optional', 'peerDependencies'],
]);

/*** Rewrite only the selected ranges while preserving each manifest's formatting. */
export async function writeUpdateEditsAsync(
  rootPath: string,
  edits: readonly ApmUpdateEdit[],
): Promise<void> {
  await Promise.all(
    [...groupBy(edits, (edit) => edit.manifestPath).entries()].map(async ([file, changes]) => {
      const manifestPath = resolvePathWithinRoot(rootPath, file);
      const content = await readFile(manifestPath, 'utf8');
      const tabSize = /\n( +)"/u.exec(content)?.[1]?.length ?? 2;
      const updated = changes.reduce(
        (text, { kind, name, targetRange }) =>
          applyEdits(
            text,
            modify(text, [SECTIONS.get(kind) ?? 'dependencies', name], targetRange, {
              formattingOptions: { insertSpaces: true, tabSize, eol: '\n' },
            }),
          ),
        content,
      );
      await writeFile(manifestPath, updated, 'utf8');
    }),
  );
}
