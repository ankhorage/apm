import type {
  ApmAvailabilityEvidence,
  ApmPackageAvailabilityEvidence,
} from '../../../types/status.js';

/*** Look up availability by stable request identity and preserve missing evidence as unknown. */
export function findPackageAvailability(
  packageId: string,
  name: string,
  availability: ApmAvailabilityEvidence,
  subject: string,
): ApmPackageAvailabilityEvidence {
  return (
    availability.packages.find((item) => item.packageId === packageId) ?? {
      packageId,
      name,
      state: 'unknown',
      reason: `No availability evidence was returned for this ${subject}.`,
    }
  );
}
