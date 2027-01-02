import { cp, mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const EXCLUDED = new Set(['.apm', '.git', 'node_modules']);

export interface ProjectTreeSnapshot {
  readonly disposeAsync: () => Promise<void>;
  /** Bring every project file back, including deleting files created since the snapshot. */
  readonly restoreAsync: () => Promise<void>;
}

/***
 * Copy the project tree so arbitrary owner-command writes can be undone.
 *
 * Installed packages are rebuilt from the restored lockfile; Git and APM state are left alone.
 */
export async function snapshotProjectTreeAsync(rootPath: string): Promise<ProjectTreeSnapshot> {
  const backup = await mkdtemp(path.join(tmpdir(), 'ankhorage-apm-reconcile-'));
  const files = await listFilesAsync(rootPath, '');
  await copyAsync(rootPath, backup, files);
  return {
    disposeAsync: () => rm(backup, { recursive: true, force: true }),
    restoreAsync: async () => {
      const kept = new Set(files);
      const created = (await listFilesAsync(rootPath, '')).filter((file) => !kept.has(file));
      await Promise.all(created.map((file) => rm(path.join(rootPath, file), { force: true })));
      await copyAsync(backup, rootPath, files);
    },
  };
}

/*** List files and links below one directory, never descending into excluded ones. */
async function listFilesAsync(rootPath: string, directory: string): Promise<readonly string[]> {
  const entries = await readdir(path.join(rootPath, directory), { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry): Promise<readonly string[]> => {
      if (EXCLUDED.has(entry.name)) return [];
      const relative = path.join(directory, entry.name);
      return entry.isDirectory() ? listFilesAsync(rootPath, relative) : [relative];
    }),
  );
  return nested.flat();
}

/*** Copy the listed files, preserving links as links. */
async function copyAsync(from: string, to: string, files: readonly string[]): Promise<void> {
  await Promise.all(
    files.map(async (file) => {
      const destination = path.join(to, file);
      await mkdir(path.dirname(destination), { recursive: true });
      await rm(destination, { force: true });
      await cp(path.join(from, file), destination, { verbatimSymlinks: true });
    }),
  );
}
