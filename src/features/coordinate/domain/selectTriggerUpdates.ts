import type { ApmUpdateSelector } from '../../../types/update-repository.js';

/***
 * Map a GitHub Actions trigger to the coordinator runs it owes, in order.
 *
 * A `repository_dispatch` release only wakes the coordinator: every internal dependency is
 * reconciled against the registry, so a lost or superseded event needs no replay. The schedule
 * additionally installs external updates.
 */
export function selectTriggerUpdates(eventName: string): readonly ApmUpdateSelector[] {
  if (eventName === 'repository_dispatch') return [{ kind: 'ankhorage' }];
  if (eventName === 'schedule') return [{ kind: 'ankhorage' }, { kind: 'external' }];
  throw new Error(`Unsupported update trigger: ${eventName || '(none)'}.`);
}
