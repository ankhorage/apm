import type { ApmApplyCancellationPort, ApmApplyProgressPort, ApmApplyStepPort } from './apply.js';
import type { ApmProjectStatusPort } from './status-project.js';

export interface ApmApplyProjectOptions {
  readonly cancellation?: ApmApplyCancellationPort;
  readonly ownerStep?: ApmApplyStepPort;
  readonly progress?: ApmApplyProgressPort;
  readonly status?: ApmProjectStatusPort;
}
