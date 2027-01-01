import { describe, expect, test } from 'bun:test';

import { selectTriggerUpdates } from './selectTriggerUpdates.js';

describe('selectTriggerUpdates', () => {
  test('reconciles internal packages after a release', () => {
    expect(selectTriggerUpdates('repository_dispatch')).toEqual([{ kind: 'ankhorage' }]);
  });

  test('catches up internally before installing external updates on the schedule', () => {
    expect(selectTriggerUpdates('schedule')).toEqual([{ kind: 'ankhorage' }, { kind: 'external' }]);
  });

  test('refuses any other trigger', () => {
    expect(() => selectTriggerUpdates('push')).toThrow('Unsupported update trigger: push.');
  });
});
