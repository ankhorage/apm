export interface ApmPackageManagerCommand {
  readonly args: readonly string[];
  readonly executable: string;
}

export interface ApmPackageManagerCommandResult {
  readonly exitCode: number;
  readonly stderr: string;
  readonly stdout: string;
}

export interface ApmPackageManagerCommandOptions {
  readonly lifecycleScripts: boolean;
  /** Per-command environment overrides; an undefined value removes the inherited variable. */
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly timeoutMs?: number;
}
