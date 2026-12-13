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
  readonly timeoutMs?: number;
}
