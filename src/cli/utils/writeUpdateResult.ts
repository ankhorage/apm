import type { ApmCliContext } from '../../types/cli.js';
import type { ApmCoordinateUpdatesResult } from '../../types/coordinate-updates.js';

/*** Report one coordinator run; exit code 2 reports blocked repositories. */
export function writeUpdateResult(
  { completed, blocked }: ApmCoordinateUpdatesResult,
  context: ApmCliContext,
): number {
  for (const { repository, pullRequest, releases } of completed) {
    const pull = pullRequest === undefined ? '' : ` merged #${pullRequest}`;
    const released = releases.length === 0 ? '' : ` published ${releases.join(', ')}`;
    context.writeStdout(`${repository}:${pull}${released}\n`);
  }
  for (const { repository, reason } of blocked) {
    context.writeStdout(`${repository}: blocked, ${reason}\n`);
  }
  context.writeStdout(
    blocked.length === 0
      ? 'APM update: all selected repositories are current.\n'
      : `APM update: ${blocked.length} repositories are blocked.\n`,
  );
  return blocked.length === 0 ? 0 : 2;
}
