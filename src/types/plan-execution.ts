import type { ApmPackageManagerName } from './status.js';
import type {
  ApmExtensionArtifactIdentity,
  ApmMigrationPlanResult,
  ApmProjectionPlanResult,
} from './update-extension.js';
import type {
  ApmMigrationDescriptor,
  ApmProjectionDescriptor,
  ApmReleaseEffect,
} from './update-protocol.js';

export type ApmPlanValidationCheck =
  | {
      readonly args: readonly string[];
      readonly executable: string;
      readonly id: string;
      readonly kind: 'command';
      readonly cwd?: string;
      readonly timeoutMs?: number;
    }
  | {
      readonly id: string;
      readonly kind: 'dependency-state';
    };

export type ApmPlanStepExecution =
  | {
      readonly artifact: ApmExtensionArtifactIdentity;
      readonly descriptor: ApmMigrationDescriptor;
      readonly kind: 'migration';
      readonly plan: ApmMigrationPlanResult;
    }
  | {
      readonly artifact: ApmExtensionArtifactIdentity;
      readonly descriptor: ApmProjectionDescriptor;
      readonly kind: 'projection';
      readonly plan: ApmProjectionPlanResult;
    }
  | {
      readonly checks: readonly ApmPlanValidationCheck[];
      readonly kind: 'validation';
    }
  | {
      readonly effect: ApmReleaseEffect;
      readonly kind: 'follow-up';
    }
  | {
      readonly filePaths: readonly string[];
      readonly kind: 'dependency-files';
    }
  | {
      readonly hostId: string;
      readonly kind: 'host-restart';
      readonly requiredVersion: string;
    }
  | {
      readonly installRootPath: string;
      readonly kind: 'install';
      readonly lifecycleScripts: boolean;
      readonly manager: ApmPackageManagerName;
      readonly packageIds: readonly string[];
      readonly linker?: string;
      readonly managerVersion?: string;
    };
