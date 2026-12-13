import { isRecord } from '@ankhorage/utility/object';

/*** Read string-valued entries from untrusted lockfile dependency metadata. */
export function readStringEntries(value: unknown): readonly [string, string][] {
  if (!isRecord(value)) return [];
  return Object.entries(value).flatMap(([name, entryValue]) =>
    typeof entryValue === 'string' ? [[name, entryValue] as [string, string]] : [],
  );
}
