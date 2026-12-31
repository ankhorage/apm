import { on } from 'node:events';
import { emitKeypressEvents, type Key } from 'node:readline';

import type { ApmChecklist, ApmChecklistKey } from '../../../../types/apm-config.js';
import { reduceChecklist } from '../../domain/reduceChecklist.js';

const PAGE_SIZE = 15;

interface ChecklistInput extends NodeJS.ReadableStream {
  readonly setRawMode?: (enabled: boolean) => unknown;
}

/***
 * Run an interactive terminal checklist: arrows move, Space toggles, "a" selects all or none,
 * Enter confirms, and Escape or Ctrl+C cancels with an undefined result.
 */
export async function selectWithTerminalChecklistAsync(
  checklist: ApmChecklist,
  input: ChecklistInput,
  output: NodeJS.WritableStream,
): Promise<readonly string[] | undefined> {
  emitKeypressEvents(input);
  input.setRawMode?.(true);
  const keys = on(input, 'keypress', { close: ['end', 'close'] });
  input.resume();
  try {
    output.write('Space toggle · a select all · Enter save · Esc cancel\n');
    return await readSelectionAsync(checklist, keys, output, 0);
  } finally {
    await keys.return?.();
    input.setRawMode?.(false);
    input.pause();
  }
}

/*** Redraw the checklist and consume buffered key presses until confirmed or cancelled. */
async function readSelectionAsync(
  checklist: ApmChecklist,
  keys: AsyncIterator<unknown[]>,
  output: NodeJS.WritableStream,
  drawnLines: number,
): Promise<readonly string[] | undefined> {
  const lines = renderChecklist(checklist);
  const rewind = drawnLines === 0 ? '' : `\u001B[${drawnLines}A\u001B[0J`;
  output.write(`${rewind}${lines.join('\n')}\n`);

  const next = await keys.next();
  if (next.done === true) return undefined;
  const key = next.value[1] as Key | undefined;
  if (key?.name === 'escape' || (key?.ctrl === true && key.name === 'c')) return undefined;
  if (key?.name === 'return' || key?.name === 'enter') {
    return checklist.items.filter((item) => checklist.selected.has(item));
  }
  const action = toChecklistKey(key?.name);
  return readSelectionAsync(
    action === undefined ? checklist : reduceChecklist(checklist, action),
    keys,
    output,
    lines.length,
  );
}

/*** Translate one terminal key name into a checklist action. */
function toChecklistKey(name: string | undefined): ApmChecklistKey | undefined {
  if (name === 'up' || name === 'k') return 'up';
  if (name === 'down' || name === 'j') return 'down';
  if (name === 'space') return 'toggle';
  if (name === 'a') return 'all';
  return undefined;
}

/*** Render the page of entries around the cursor plus the current selection count. */
function renderChecklist({ cursor, items, selected }: ApmChecklist): readonly string[] {
  const start = Math.floor(cursor / PAGE_SIZE) * PAGE_SIZE;
  const rows = items.slice(start, start + PAGE_SIZE).map((item, offset) => {
    const pointer = start + offset === cursor ? '>' : ' ';
    return `${pointer} [${selected.has(item) ? 'x' : ' '}] ${item}`;
  });
  return [...rows, `${selected.size} of ${items.length} selected`];
}
