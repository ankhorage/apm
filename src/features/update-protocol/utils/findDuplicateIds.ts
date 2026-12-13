/*** Return each identifier that appears more than once, in first-seen order. */
export function findDuplicateIds(ids: readonly string[]): readonly string[] {
  return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
}
