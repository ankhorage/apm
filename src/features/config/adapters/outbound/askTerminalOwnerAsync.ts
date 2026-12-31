import { createInterface } from 'node:readline/promises';

/*** Ask for one GitHub user or organization; an empty answer without default cancels. */
export async function askTerminalOwnerAsync(
  defaultOwner: string | undefined,
  input: NodeJS.ReadableStream,
  output: NodeJS.WritableStream,
): Promise<string | undefined> {
  const readline = createInterface({ input, output, terminal: true });
  const cancelled = new AbortController();
  readline.once('SIGINT', () => cancelled.abort());
  readline.once('close', () => cancelled.abort());
  try {
    const hint = defaultOwner === undefined ? '' : ` (${defaultOwner})`;
    const answer = await readline.question(`GitHub user or organization${hint}: `, {
      signal: cancelled.signal,
    });
    return answer.trim() || defaultOwner;
  } catch (error) {
    if (cancelled.signal.aborted) return undefined;
    throw error;
  } finally {
    readline.close();
  }
}
