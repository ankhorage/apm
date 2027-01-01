import type { ApmStatusAvailabilityPort } from '../../../../types/status.js';

/*** Read the latest published version of each internal package; unpublished names are omitted. */
export async function readPublishedVersionsAsync(
  registry: ApmStatusAvailabilityPort,
  packageNames: readonly string[],
): Promise<Readonly<Record<string, string>>> {
  const evidence = await registry.queryAvailabilityAsync({
    rootPath: process.cwd(),
    mode: 'refresh',
    packages: packageNames.map((name) => ({
      packageId: name,
      name,
      role: 'application',
      source: 'registry',
    })),
  });
  return Object.fromEntries(
    evidence.packages.flatMap(({ name, latestVersion }) =>
      latestVersion === undefined ? [] : [[name, latestVersion] as const],
    ),
  );
}
