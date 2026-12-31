import type { ApmConfig } from '../../../types/apm-config.js';

/*** Replace one owner's selection while keeping every other owner's repositories. */
export function replaceOwnerSelection(
  config: ApmConfig,
  owner: string,
  selected: readonly string[],
): ApmConfig {
  const prefix = `${owner.toLowerCase()}/`;
  const others = config.repositories.filter(
    (repository) => !repository.toLowerCase().startsWith(prefix),
  );
  return { repositories: [...new Set([...others, ...selected])].sort() };
}
