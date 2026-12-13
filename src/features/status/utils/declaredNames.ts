import type { ApmManagerInspectionInput } from '../../../types/status-inventory.js';

import { declarationPairs } from './declarationPairs.js';

/*** List unique declared dependency names across all manifest dependency sections. */
export function declaredNames(
  manifest: ApmManagerInspectionInput['root']['manifests'][number],
): readonly string[] {
  return [...new Set(declarationPairs(manifest).map(([name]) => name))];
}
