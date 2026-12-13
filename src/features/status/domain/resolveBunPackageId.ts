import { parseBunPackagePath } from './parseBunPackagePath.js';

/*** Follow the nearest Bun placement, preserving nested/scoped instances instead of selecting by name. */
export function resolveBunPackageId(
  from: readonly string[],
  name: string,
  packages: Readonly<Record<string, unknown>>,
): string | undefined {
  if (parseBunPackagePath(name)?.length !== 1) return undefined;
  const candidates = Array.from({ length: from.length + 1 }, (_, index) =>
    [...from.slice(0, from.length - index), name].join('/'),
  );
  const selected = candidates.find((candidate) => Object.hasOwn(packages, candidate));
  return selected === undefined ? undefined : `bun:${selected}`;
}
