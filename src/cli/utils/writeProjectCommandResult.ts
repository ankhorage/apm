/*** Render one command result as stable JSON or as a newline-terminated terminal summary. */
export function writeProjectCommandResult(
  writeStdout: (text: string) => void,
  json: boolean,
  result: unknown,
  summaryLines: readonly string[],
): void {
  writeStdout(json ? `${JSON.stringify(result, null, 2)}\n` : summaryLines.join('\n') + '\n');
}
