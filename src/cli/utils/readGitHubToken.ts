import type { ApmCliContext } from '../../types/cli.js';

/*** Read the existing authenticated GitHub context from the command environment. */
export function readGitHubToken(command: string, context: ApmCliContext): string {
  const env = context.env ?? process.env;
  const accessToken = [env.GH_TOKEN, env.GITHUB_TOKEN].map((token) => token?.trim()).find(Boolean);
  if (accessToken === undefined) {
    throw new Error(
      `apm ${command} needs an authenticated GitHub token in GH_TOKEN or GITHUB_TOKEN.`,
    );
  }
  return accessToken;
}
