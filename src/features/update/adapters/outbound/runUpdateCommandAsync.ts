import { runPackageManagerCommandAsync } from '../../../../utils/runPackageManagerCommandAsync.js';

const COMMAND_TIMEOUT_MS = 600_000;

/*** Run one candidate command with lifecycle scripts disabled and fail with its diagnostics. */
export async function runUpdateCommandAsync(
  executable: string,
  args: readonly string[],
  cwd: string,
): Promise<string> {
  const result = await runPackageManagerCommandAsync({ executable, args }, cwd, {
    lifecycleScripts: false,
    timeoutMs: COMMAND_TIMEOUT_MS,
  });
  if (result.exitCode !== 0) {
    const detail = result.stderr.trim() || result.stdout.trim();
    throw new Error(`${executable} ${args.join(' ')} failed (${result.exitCode}): ${detail}`);
  }
  return result.stdout;
}
