export interface ApmApplyFileSnapshot {
  readonly exists: boolean;
  readonly path: string;
  readonly contentBase64?: string;
}

export interface ApmApplyStepSnapshot {
  readonly files: readonly ApmApplyFileSnapshot[];
  readonly schemaVersion: 1;
  readonly stepId: string;
}
