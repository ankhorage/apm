import type { ApmExtensionArtifactIdentity } from './update-extension.js';
import type { ApmMigrationArtifactRole } from './update-protocol.js';

export interface ApmExtensionArtifactIdentityRequest {
  readonly descriptorDigest: string;
  readonly packageName: string;
  readonly role: ApmMigrationArtifactRole;
  readonly rootPath: string;
  readonly version: string;
}

export type ApmExtensionArtifactIdentityResolution =
  | {
      readonly artifact: ApmExtensionArtifactIdentity;
      readonly evidence: readonly string[];
      readonly state: 'resolved';
    }
  | {
      readonly evidence: readonly string[];
      readonly reason: string;
      readonly state: 'unavailable';
    };
