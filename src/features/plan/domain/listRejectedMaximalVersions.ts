import { parse } from 'jsonc-parser';
import { satisfies } from 'semver';

import { isRecord } from '@ankhorage/utility/object';

import type { ApmPlanDependencyTarget, ApmPlanResolutionResult } from '../../../types/plan.js';
import { parseBunPackagePath } from '../../status/domain/parseBunPackagePath.js';
import { resolveBunPackageId } from '../../status/domain/resolveBunPackageId.js';

export interface RejectedMaximalVersions {
  readonly evidence: readonly string[];
  /** `name@version` choices to exclude before resolving again. */
  readonly rejected: readonly string[];
}

/***
 * Derive which selected versions native resolution disproved.
 *
 * Bun accepts unmet peers, so the planned Bun lock graph is checked for transitive peer ranges which
 * a changed direct target violates. A failing native command rejects the targets it names.
 */
export function listRejectedMaximalVersions(
  resolutions: readonly ApmPlanResolutionResult[],
  targets: readonly ApmPlanDependencyTarget[],
): RejectedMaximalVersions {
  const failed = resolutions.flatMap(({ blockers }) => blockers);
  if (failed.length > 0) {
    const text = failed.flatMap(({ evidence }) => evidence).join('\n');
    const named = targets.filter(({ name }) => text.includes(name));
    return {
      rejected: unique(named.map(rejectionKey)),
      evidence: failed.map((item) => item.reason),
    };
  }
  const violations = resolutions.flatMap((resolution) => peerViolations(resolution, targets));
  return {
    rejected: unique(violations.map(({ target }) => rejectionKey(target))),
    evidence: unique(violations.map(({ evidence }) => evidence)),
  };
}

interface PeerViolation {
  readonly evidence: string;
  readonly target: ApmPlanDependencyTarget;
}

/*** Check every locked peer requirement which involves a changed direct target. */
function peerViolations(
  resolution: ApmPlanResolutionResult,
  targets: readonly ApmPlanDependencyTarget[],
): readonly PeerViolation[] {
  const lock = resolution.files.find(({ path }) => path.endsWith('bun.lock'))?.afterContent;
  if (lock === undefined) return [];
  const parsed: unknown = parse(lock);
  if (!isRecord(parsed) || !isRecord(parsed.packages)) return [];
  const { packages } = parsed;
  return Object.entries(packages).flatMap(([key, entry]) => {
    if (!Array.isArray(entry)) return [];
    const metadata: unknown = entry.find((item) => isRecord(item));
    if (!isRecord(metadata) || !isRecord(metadata.peerDependencies)) return [];
    const owner = lockedVersion(entry);
    const segments = parseBunPackagePath(key);
    if (segments === undefined) return [];
    return Object.entries(metadata.peerDependencies).flatMap(([peer, range]) => {
      if (typeof range !== 'string') return [];
      const peerId = resolveBunPackageId(segments, peer, packages);
      const peerEntry = peerId === undefined ? undefined : packages[peerId.slice('bun:'.length)];
      const version = Array.isArray(peerEntry) ? lockedVersion(peerEntry) : undefined;
      if (version === undefined || satisfies(version, range, { includePrerelease: true })) {
        return [];
      }
      // Prefer moving the provider back; otherwise the package which demands the peer.
      const ownerName = segments.at(-1);
      const target =
        targets.find((item) => item.name === peer && item.targetVersion === version) ??
        targets.find((item) => item.name === ownerName && item.targetVersion === owner);
      return target === undefined
        ? []
        : [
            {
              target,
              evidence: `${key}@${owner ?? '?'} requires ${peer}@${range}, got ${version}`,
            },
          ];
    });
  });
}

/*** Read the exact version of one serialized Bun package locator. */
function lockedVersion(entry: readonly unknown[]): string | undefined {
  const [locator] = entry;
  if (typeof locator !== 'string') return undefined;
  return locator.slice(locator.lastIndexOf('@') + 1).split('+')[0];
}

/*** Identify one disproved choice. */
function rejectionKey({ name, targetVersion }: ApmPlanDependencyTarget): string {
  return `${name}@${targetVersion}`;
}

/*** Keep stable first-seen order without duplicates. */
function unique(values: readonly string[]): readonly string[] {
  return [...new Set(values)];
}
