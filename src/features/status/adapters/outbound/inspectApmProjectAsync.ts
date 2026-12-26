import { inspectProjectAsync } from '@ankhorage/project-detector/node';
import type { ProjectInspection } from '@ankhorage/project-detector/types';

/***
 * Inspect the project evidence APM evaluates. An Ankhorage app manifest carries no dependency
 * evidence and can exceed the detector's manifest budget, so it stays outside the inspection.
 */
export async function inspectApmProjectAsync(rootPath: string): Promise<ProjectInspection> {
  return inspectProjectAsync(rootPath, { excludeFiles: ['**/ankh.config.json'] });
}
