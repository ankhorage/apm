import { expect, test } from 'bun:test';

import type { ProjectInspection } from '@ankhorage/project-detector/types';

import type {
  ApmAvailabilityEvidence,
  ApmDependencyInventory,
  ApmExtensionEvidence,
  ApmInstallRootInventory,
  ApmStatusPorts,
} from '../../../types/status.js';

import { statusAsync } from './statusAsync.js';

const inspection: ProjectInspection = {
  rootPath: '/fixture',
  complete: true,
  detection: {
    traits: new Set(['typescript', 'node']),
    languages: [{ id: 'typescript', score: 10, evidence: ['package.json'], sourceRoots: ['src'] }],
    packageManagers: ['npm'],
    buildTools: [],
    findings: [],
    diagnostics: [],
  },
  packages: [],
  workspaces: [],
  directories: [],
  files: [],
  manifests: ['package.json'],
  diagnostics: [],
};

const installRoot: ApmInstallRootInventory = {
  id: '.',
  rootPath: '/fixture',
  packagePaths: ['.'],
  manager: {
    name: 'npm',
    source: 'package-manager-field',
    state: 'selected',
    version: '12.0.2',
  },
  lockfile: {
    state: 'supported',
    path: 'package-lock.json',
    format: 'npm-package-lock',
    version: '3',
    evidence: ['package-lock.json'],
  },
  declarations: [
    {
      kind: 'dependency',
      name: 'direct',
      ownerPath: 'package.json',
      range: '^2.0.0',
      resolvedPackageId: 'node_modules/direct',
    },
  ],
  lockedPackages: [
    {
      id: 'node_modules/direct',
      name: 'direct',
      version: '1.0.0',
      source: 'registry',
      optional: false,
      dependencies: [
        { name: 'transitive', packageId: 'node_modules/transitive', requested: '^1.0.0' },
      ],
    },
    {
      id: 'node_modules/transitive',
      name: 'transitive',
      version: '1.0.0',
      source: 'registry',
      optional: false,
      dependencies: [],
    },
    {
      id: 'node_modules/missing',
      name: 'missing',
      version: '1.0.0',
      source: 'registry',
      optional: false,
      dependencies: [],
    },
  ],
  installedPackages: [
    {
      packageId: 'node_modules/direct',
      source: 'node-modules',
      state: 'present',
      version: '1.0.0',
    },
    {
      packageId: 'node_modules/transitive',
      source: 'node-modules',
      state: 'present',
      version: '1.0.0',
    },
    {
      packageId: 'node_modules/missing',
      reason: 'package directory missing',
      source: 'node-modules',
      state: 'absent',
    },
  ],
  complete: true,
  diagnostics: [],
};

const inventory: ApmDependencyInventory = {
  complete: true,
  diagnostics: [],
  roots: [installRoot],
};

const availability: ApmAvailabilityEvidence = {
  complete: true,
  diagnostics: [],
  packages: [
    {
      compatibleVersion: '2.5.0',
      latestVersion: '3.0.0',
      name: 'direct',
      packageId: '.::node_modules/direct',
      state: 'known',
    },
    {
      compatibleVersion: '1.1.0',
      latestVersion: '1.1.0',
      name: 'transitive',
      packageId: '.::node_modules/transitive',
      state: 'known',
    },
    {
      compatibleVersion: '1.0.0',
      latestVersion: '1.0.0',
      name: 'missing',
      packageId: '.::node_modules/missing',
      state: 'known',
    },
  ],
};

const extensions: ApmExtensionEvidence = {
  state: 'available',
  complete: true,
  observations: [
    {
      packageId: '.::node_modules/direct',
      projection: 'stale',
      migration: 'pending',
      evidence: ['generated projection differs'],
    },
  ],
  diagnostics: [],
};

test('distinguishes declaration, lock, installation, transitive, projection, and migration drift', async () => {
  const result = await statusAsync(
    { rootPath: '/fixture' },
    createPorts({ inventory, availability, extensions }),
  );
  const codes = result.findings.map((finding) => finding.code);

  expect(result.currency).toBe('outdated');
  expect(result.complete).toBe(true);
  expect(codes).toContain('declared-changed');
  expect(codes).toContain('lock-stale');
  expect(codes).toContain('install-absent');
  expect(codes).toContain('transitive-update');
  expect(codes).toContain('projection-stale');
  expect(codes).toContain('migration-pending');
  expect(
    result.dependencies.find((dependency) => dependency.name === 'transitive')?.dependencyPaths,
  ).toEqual([['.::node_modules/direct', '.::node_modules/transitive']]);
  expect(() => JSON.stringify(result)).not.toThrow();
});

test('never reports current when registry availability is unknown', async () => {
  const unknownAvailability: ApmAvailabilityEvidence = {
    complete: false,
    diagnostics: [],
    packages: installRoot.lockedPackages.map((pkg) => ({
      packageId: `.::${pkg.id}`,
      name: pkg.name,
      state: 'unknown' as const,
      reason: 'offline cache miss',
    })),
  };
  const result = await statusAsync(
    { rootPath: '/fixture', availability: 'offline' },
    createPorts({
      inventory,
      availability: unknownAvailability,
      extensions: { ...extensions, observations: [] },
    }),
  );

  expect(result.complete).toBe(false);
  expect(result.currency).toBe('unknown');
  expect(result.findings.map((finding) => finding.code)).toContain('availability-unknown');
});

test('never reports current when Project Detector inspection is truncated', async () => {
  const result = await statusAsync(
    { rootPath: '/fixture' },
    createPorts({
      inspection: {
        ...inspection,
        complete: false,
        diagnostics: [{ code: 'entry-budget', message: 'truncated' }],
      },
      inventory,
      availability,
      extensions: { ...extensions, observations: [] },
    }),
  );

  expect(result.complete).toBe(false);
  expect(result.currency).toBe('unknown');
  expect(result.diagnostics[0]?.code).toBe('project-detector.entry-budget');
});

test('keeps host updates separate from application dependency updates', async () => {
  const hostAvailability: ApmAvailabilityEvidence = {
    ...availability,
    packages: [
      ...availability.packages,
      {
        compatibleVersion: '0.2.0',
        latestVersion: '0.2.0',
        name: '@ankhorage/apm',
        packageId: 'host:apm',
        state: 'known',
      },
    ],
  };
  const result = await statusAsync(
    {
      rootPath: '/fixture',
      hostPackages: [{ id: 'apm', name: '@ankhorage/apm', version: '0.1.0' }],
    },
    createPorts({
      inventory,
      availability: hostAvailability,
      extensions: { ...extensions, observations: [] },
    }),
  );

  expect(result.hosts[0]?.findings.map((finding) => finding.code)).toContain('host-update');
});

/*** Build deterministic fake outbound ports for status behavior tests. */
function createPorts(input: {
  readonly availability: ApmAvailabilityEvidence;
  readonly extensions: ApmExtensionEvidence;
  readonly inventory: ApmDependencyInventory;
  readonly inspection?: ProjectInspection;
}): ApmStatusPorts {
  return {
    projectInspection: {
      inspectProjectAsync: () => Promise.resolve(input.inspection ?? inspection),
    },
    dependencyInventory: {
      inspectDependencyInventoryAsync: () => Promise.resolve(input.inventory),
    },
    availability: {
      queryAvailabilityAsync: () => Promise.resolve(input.availability),
    },
    extensions: {
      inspectExtensionEvidenceAsync: () => Promise.resolve(input.extensions),
    },
  };
}
