import type { ApmConfigPorts, ApmConfigureResult } from '../../../types/apm-config.js';
import { replaceOwnerSelection } from '../domain/replaceOwnerSelection.js';

/*** Select one owner's managed repositories and persist them; cancelling writes nothing. */
export async function configureAsync(ports: ApmConfigPorts): Promise<ApmConfigureResult> {
  const config = await ports.readConfigAsync();
  const savedOwners = [...new Set(config.repositories.map((name) => name.split('/')[0]))];
  const requested = await ports.askOwnerAsync(
    savedOwners.length === 1 ? savedOwners[0] : undefined,
  );
  if (requested === undefined) return { status: 'cancelled' };

  const { owner, repositories } = await ports.listRepositoriesAsync(requested);
  if (repositories.length === 0) return { status: 'empty', owner };

  const saved = new Set(config.repositories.map((name) => name.toLowerCase()));
  const selected = await ports.selectRepositoriesAsync({
    cursor: 0,
    items: repositories,
    selected: new Set(repositories.filter((name) => saved.has(name.toLowerCase()))),
  });
  if (selected === undefined) return { status: 'cancelled' };

  const next = replaceOwnerSelection(config, owner, selected);
  await ports.writeConfigAsync(next);
  return { status: 'saved', owner, config: next };
}
