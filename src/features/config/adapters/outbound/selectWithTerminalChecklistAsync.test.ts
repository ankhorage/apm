import { describe, expect, test } from 'bun:test';
import { PassThrough } from 'node:stream';

import { selectWithTerminalChecklistAsync } from './selectWithTerminalChecklistAsync.js';

const DOWN = '\u001B[B';
const ITEMS = ['o/one', 'o/two', 'o/three'];

describe('selectWithTerminalChecklistAsync', () => {
  test('toggles with Space and confirms with Enter', async () => {
    expect(await selectAsync(['o/one'], ` ${DOWN} \r`)).toEqual(['o/two']);
  });

  test('selects all and then none with "a"', async () => {
    expect(await selectAsync(['o/one'], 'a\r')).toEqual(ITEMS);
    expect(await selectAsync(['o/one'], 'aa\r')).toEqual([]);
  });

  test('cancels with Ctrl+C', async () => {
    expect(await selectAsync([], ' \u0003')).toBeUndefined();
  });
});

/*** Drive the checklist with one buffered sequence of terminal input. */
function selectAsync(selected: readonly string[], keys: string) {
  const input = new PassThrough();
  const result = selectWithTerminalChecklistAsync(
    { cursor: 0, items: ITEMS, selected: new Set(selected) },
    input,
    new PassThrough(),
  );
  input.write(keys);
  return result;
}
