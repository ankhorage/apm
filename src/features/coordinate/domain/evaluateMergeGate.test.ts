import { describe, expect, test } from 'bun:test';

import type { ApmPullCheck, ApmPullState } from '../../../types/coordinate-updates.js';

import { evaluateMergeGate } from './evaluateMergeGate.js';

const VALIDATE: ApmPullCheck = {
  app: 'github-actions',
  conclusion: 'success',
  id: 2,
  name: 'validate',
  status: 'completed',
};

const GREEN: ApmPullState = {
  merged: false,
  open: true,
  draft: false,
  sameRepository: true,
  headSha: 'head',
  mergeable: true,
  checks: [VALIDATE],
  statuses: [],
  changesRequested: false,
  unresolvedThreads: false,
};

describe('evaluateMergeGate', () => {
  test('merges a validated, conflict-free head without findings', () => {
    const superseded = { ...VALIDATE, id: 1, conclusion: 'failure' };

    expect(evaluateMergeGate({ ...GREEN, checks: [superseded, VALIDATE] }, 'head').action).toBe(
      'merge',
    );
  });

  test('waits without validation, for pending status and unknown mergeability', () => {
    const { mergeable, ...unknown } = GREEN;

    expect(mergeable).toBe(true);
    expect(evaluateMergeGate({ ...GREEN, checks: [] }, 'head').action).toBe('wait');
    expect(
      evaluateMergeGate({ ...GREEN, statuses: [{ context: 'a', state: 'pending' }] }, 'head')
        .action,
    ).toBe('wait');
    expect(evaluateMergeGate(unknown, 'head').action).toBe('wait');
  });

  test('blocks conflicts, a moved head, failed statuses and unresolved findings', () => {
    const blocked: readonly ApmPullState[] = [
      { ...GREEN, mergeable: false },
      { ...GREEN, headSha: 'other' },
      { ...GREEN, statuses: [{ context: 'a', state: 'failure' }] },
      { ...GREEN, unresolvedThreads: true },
      { ...GREEN, changesRequested: true },
    ];

    expect(blocked.map((state) => evaluateMergeGate(state, 'head').action)).toEqual([
      'block',
      'block',
      'block',
      'block',
      'block',
    ]);
  });
});
