export interface ApmPlanStageFile {
  readonly relativePath: string;
  readonly role: 'configuration' | 'mutable';
  readonly sourcePath: string;
  readonly stagedPath: string;
  readonly beforeContent?: string;
}

export interface ApmPlanStage {
  readonly files: readonly ApmPlanStageFile[];
  readonly rootPath: string;
}

export interface ApmPackageManagerPlanCommand {
  readonly args: readonly string[];
  readonly executable: string;
}

export interface ApmPlanCommandResult {
  readonly exitCode: number;
  readonly stderr: string;
  readonly stdout: string;
}
