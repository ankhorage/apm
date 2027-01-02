import { describe, expect, test } from 'bun:test';

import type { ApmUpdateManifest } from '../../../types/update-repository.js';

import { findDeclarationViolations } from './findDeclarationViolations.js';

const manifest = (range: string): ApmUpdateManifest => ({
  manifestPath: 'package.json',
  isPrivate: true,
  declarations: [{ kind: 'dependency', name: 'expo', range }],
});

describe('findDeclarationViolations', () => {
  test('rejects a lowered declaration and accepts a raised one', () => {
    expect(findDeclarationViolations([manifest('^55.0.2')], [manifest('^55.0.1')], [])).toEqual([
      'package.json: expo changed from ^55.0.2 to ^55.0.1',
    ]);
    expect(findDeclarationViolations([manifest('^55.0.2')], [manifest('^55.0.3')], [])).toEqual([]);
  });
});
