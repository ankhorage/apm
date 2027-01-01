import { runPackageManagerCommandAsync } from '../../../../utils/runPackageManagerCommandAsync.js';

const GIT_TIMEOUT_MS = 300_000;

/***
 * Run git against a candidate checkout without letting the checkout execute code.
 *
 * The access token reaches git only through this process environment and only for github.com; it is
 * never written to the checkout.
 */
export async function runGitAsync(
  args: readonly string[],
  cwd: string,
  accessToken: string,
): Promise<string> {
  const credentials = Buffer.from(`x-access-token:${accessToken}`).toString('base64');
  const result = await runPackageManagerCommandAsync(
    {
      executable: 'git',
      args: ['-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', ...args],
    },
    cwd,
    {
      lifecycleScripts: false,
      timeoutMs: GIT_TIMEOUT_MS,
      env: {
        GIT_TERMINAL_PROMPT: '0',
        GIT_CONFIG_COUNT: '1',
        GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
        GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${credentials}`,
      },
    },
  );
  if (result.exitCode !== 0) {
    throw new Error(`git ${args[0] ?? ''} failed (${result.exitCode}): ${result.stderr.trim()}`);
  }
  return result.stdout;
}
