import { expect, test } from 'bun:test';

import type { ApmPlanPolicy } from '../../../types/plan.js';
import type { ApmStatusDependency, ApmStatusResult } from '../../../types/status.js';

import { buildPlanResolutionRequests } from './buildPlanResolutionRequests.js';

const POLICY: ApmPlanPolicy = {
  dependencyUpdates: 'safe',
  selections: [],
  repairInstallations: true,
  repairProjections: true,
  maxGeneratorIterations: 4,
};

test('does not repair an absent optional transitive without an install-absent finding', () => {
  const status = statusFixture(optionalTransitiveDependency());

  const result = buildPlanResolutionRequests(status, POLICY, []);

  expect(result.requests).toEqual([]);
  expect(result.blockers).toEqual([]);
});

test('repairs a required absent package when status reports install-absent', () => {
  const status = statusFixture(requiredAbsentDependency());

  const result = buildPlanResolutionRequests(status, POLICY, []);

  expect(result.requests).toHaveLength(1);
  expect(result.requests[0]).toMatchObject({
    installRootId: '.',
    installRootPath: '/project',
    manager: 'bun',
    targets: [],
  });
  expect(result.blockers).toEqual([]);
});

function statusFixture(dependency: ApmStatusDependency): ApmStatusResult {
  return {
    schemaVersion: 2,
    operation: 'status',
    rootPath: '/project',
    complete: true,
    currency: 'outdated',
    project: {
      traits: ['javascript'],
      languages: [],
      packageManagers: ['bun'],
      buildTools: [],
      packageCount: 1,
      workspaceCount: 0,
    },
    installRoots: [
      {
        id: '.',
        rootPath: '/project',
        packagePaths: ['/project'],
        manager: {
          name: 'bun',
          source: 'package-manager-field',
          state: 'selected',
          version: '1.4.2',
        },
        linker: 'isolated',
        lockfile: {
          state: 'supported',
          path: '/project/bun.lock',
          format: 'bun-text-lock',
          version: '2',
          evidence: ['bun.lock'],
        },
        declarations: [],
        lockedPackages: [],
        installedPackages: [dependency.installed],
        complete: true,
        diagnostics: [],
      },
    ],
    dependencies: [dependency],
    hosts: [],
    extensions: { state: 'unavailable', complete: true, observations: [], diagnostics: [] },
    findings: dependency.findings,
    diagnostics: [],
  };
}

function optionalTransitiveDependency(): ApmStatusDependency {
  return {
    packageId: '.::bun:optional-transitive',
    installRootId: '.',
    name: 'optional-transitive',
    direct: false,
    lockedVersion: '1.0.0',
    installed: {
      packageId: 'bun:optional-transitive',
      reason: 'Optional platform package is not installed on this host.',
      source: 'bun-store',
      state: 'absent',
    },
    availability: {
      compatibleVersion: '1.0.0',
      latestVersion: '1.0.0',
      name: 'optional-transitive',
      packageId: '.::bun:optional-transitive',
      state: 'known',
    },
    dependencyPaths: [['.::bun:parent', '.::bun:optional-transitive']],
    findings: [],
  };
}

function requiredAbsentDependency(): ApmStatusDependency {
  const packageId = '.::bun:required-package';
  return {
    packageId,
    installRootId: '.',
    name: 'required-package',
    direct: true,
    declaration: {
      kind: 'dependency',
      name: 'required-package',
      ownerPath: 'package.json',
      range: '^1.0.0',
      resolvedPackageId: 'bun:required-package',
    },
    lockedVersion: '1.0.0',
    installed: {
      packageId: 'bun:required-package',
      reason: 'Required package is missing.',
      source: 'bun-store',
      state: 'absent',
    },
    availability: {
      packageId,
      name: 'required-package',
      state: 'known',
      latestVersion: '1.0.0',
      compatibleVersion: '1.0.0',
    },
    dependencyPaths: [[packageId]],
    findings: [
      {
        code: 'install-absent',
        scope: { kind: 'package', id: packageId },
        evidence: ['Required package is missing.'],
        reason: 'The locked package instance is not installed at the inspected project state.',
        nextAction: 'Install dependencies with the selected package manager before verification.',
      },
    ],
  };
}
