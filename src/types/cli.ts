type ApmOperation =
  'apply' | 'config' | 'health' | 'maximize' | 'plan' | 'status' | 'update' | 'verify';

export interface ApmCliContext {
  readonly cwd: string;
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly writeStderr: (text: string) => void;
  readonly writeStdout: (text: string) => void;
}

export interface ApmCliCommand {
  readonly capability: `apm.${ApmOperation}`;
  readonly path: readonly [ApmOperation];
  readonly summary: string;
  readonly executeAsync: (
    argv: readonly string[],
    context: ApmCliContext,
  ) => number | Promise<number>;
}
