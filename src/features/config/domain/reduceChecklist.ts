import type { ApmChecklist, ApmChecklistKey } from '../../../types/apm-config.js';

/*** Apply one navigation or selection key to an immutable checklist. */
export function reduceChecklist(checklist: ApmChecklist, key: ApmChecklistKey): ApmChecklist {
  const { cursor, items, selected } = checklist;
  if (items.length === 0) return checklist;
  if (key === 'up') return { ...checklist, cursor: (cursor + items.length - 1) % items.length };
  if (key === 'down') return { ...checklist, cursor: (cursor + 1) % items.length };
  if (key === 'all') {
    const everySelected = items.every((item) => selected.has(item));
    return { ...checklist, selected: new Set(everySelected ? [] : items) };
  }
  const current = items.at(cursor);
  return {
    ...checklist,
    selected: new Set(
      items.filter((item) => (item === current ? !selected.has(item) : selected.has(item))),
    ),
  };
}
