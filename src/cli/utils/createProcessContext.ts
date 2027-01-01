import type { ApmCliContext } from '../../types/cli.js';

/*** Bind a CLI entrypoint to the current process directory and output streams. */
export function createProcessContext(): ApmCliContext {
  return {
    cwd: process.cwd(),
    writeStdout: (text) => {
      process.stdout.write(text);
    },
    writeStderr: (text) => {
      process.stderr.write(text);
    },
  };
}
