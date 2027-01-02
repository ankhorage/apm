# @ankhorage/apm

## 0.9.0

### Minor Changes

- 558fa43: Add maximal joint dependency resolution with `apm health` and one-step `apm maximize`, and let the repository updater use the same resolution.

## 0.8.134

### Patch Changes

- a540e71: Only await and release packages the repository publishes: the root package and its workspace
  members. Example and fixture manifests are no longer expected on npm.

## 0.8.133

### Patch Changes

- 26a4a78: Add the unattended update runner which a central GitHub Actions workflow invokes for
  `package-release` dispatches and on a daily schedule, using the same coordinator as `apm update`.

## 0.8.132

### Patch Changes

- e232ff1: Update dependencies: `@ankhorage/repository`.

## 0.8.131

### Patch Changes

- 55b9b06: Add `apm update 'ankhorage/*'` and `apm update <pkg_name>`: one coordinator updates the configured
  repositories bottom-up, merges one grouped dependency pull request per repository under the trusted
  automerge rules and verifies each npm release before its consumers proceed.

## 0.8.130

### Patch Changes

- d076e36: Add `planReleaseOrder`: a pure plan of consolidated, bottom-up, parallel update waves for internal
  package releases from current manifests and published versions.

## 0.8.129

### Patch Changes

- 3a9d8ca: Add `updateRepositoryProjectAsync` (`./node`): build one dependency update candidate for a single
  repository with the latest published versions allowed by the canonical Renovate policy, lockfile
  update, Devtools synchronization and a patch Changeset when published declarations change.

## 0.8.128

### Patch Changes

- 46146bf: Update dependencies: `@ankhorage/ankh`.
- 3615e93: Update dependencies: `@ankhorage/contracts`.
- e660580: Add `apm config`: interactively select the GitHub repositories APM manages and persist them to
  `~/.ankh/apm.config.json`, with `readApmConfigAsync` and `parseApmConfig` for headless reuse.
- 023c2bc: Update dependencies: `@ankhorage/utility`.

## 0.8.127

### Patch Changes

- 0e9c8d6: Update dependencies: `@ankhorage/ankh`.

## 0.8.126

### Patch Changes

- 1acec0c: Update dependencies: `@ankhorage/contracts`.

## 0.8.125

### Patch Changes

- 471b549: Update dependencies: `@ankhorage/ankh`.

## 0.8.124

### Patch Changes

- 441eba7: Update dependencies: `@ankhorage/utility`.
- 809ed7f: Update dependencies: `@ankhorage/contracts`.

## 0.8.123

### Patch Changes

- 24e3d31: Update dependencies: `@ankhorage/ankh`.

## 0.8.122

### Patch Changes

- 52b3111: Update dependencies: `@ankhorage/contracts`.

## 0.8.121

### Patch Changes

- 84e08a2: Update dependencies: `@ankhorage/contracts`.

## 0.8.120

### Patch Changes

- bee3144: Update dependencies: `@ankhorage/ankh`.

## 0.8.119

### Patch Changes

- 2f3fb4c: Update dependencies: `@ankhorage/contracts`.
- 887b8f2: Update dependencies: `@ankhorage/ankh`.

## 0.8.118

### Patch Changes

- ac1c759: Update dependencies: `@ankhorage/contracts`.

## 0.8.117

### Patch Changes

- e8214d1: Update dependencies: `@ankhorage/ankh`.

## 0.8.116

### Patch Changes

- 6fde134: Update dependencies: `@ankhorage/contracts`.

## 0.8.115

### Patch Changes

- 0138da6: Update dependencies: `@ankhorage/ankh`.

## 0.8.114

### Patch Changes

- e02d35a: Update dependencies: `@ankhorage/utility`.

## 0.8.113

### Patch Changes

- 3222f9b: Update dependencies: `@ankhorage/project-detector`.

## 0.8.112

### Patch Changes

- 3d8778d: Update dependencies: `@ankhorage/ankh`.

## 0.8.111

### Patch Changes

- 3c54df0: Update dependencies: `@ankhorage/contracts`.

## 0.8.110

### Patch Changes

- ebdf323: Update dependencies: `@ankhorage/contracts`.

## 0.8.109

### Patch Changes

- 0613ba3: Update dependencies: `@ankhorage/ankh`.

## 0.8.108

### Patch Changes

- 363c4fe: Update dependencies: `@ankhorage/contracts`.

## 0.8.107

### Patch Changes

- c97293f: Update dependencies: `@ankhorage/ankh`.

## 0.8.106

### Patch Changes

- 48dbbd1: Update dependencies: `@ankhorage/contracts`.

## 0.8.105

### Patch Changes

- 4384887: Update dependencies: `@ankhorage/ankh`.

## 0.8.104

### Patch Changes

- c1e3b5c: Update dependencies: `@ankhorage/contracts`.

## 0.8.103

### Patch Changes

- 92257f9: Update dependencies: `@ankhorage/ankh`.

## 0.8.102

### Patch Changes

- 729f7db: Update dependencies: `@ankhorage/contracts`.

## 0.8.101

### Patch Changes

- 0fbbb2d: Update dependencies: `@ankhorage/ankh`.

## 0.8.100

### Patch Changes

- 8e192c6: Update dependencies: `@ankhorage/contracts`.

## 0.8.99

### Patch Changes

- b0ae8f1: Update dependencies: `@ankhorage/ankh`.

## 0.8.98

### Patch Changes

- d554daf: Update dependencies: `@ankhorage/contracts`.

## 0.8.97

### Patch Changes

- ae52fc3: Update dependencies: `@ankhorage/utility`.

## 0.8.96

### Patch Changes

- b833f81: Plan updates for projects with a large `ankh.config.json`. APM no longer reads that file while inspecting a project, so it cannot make dependency evidence incomplete.

## 0.8.95

### Patch Changes

- eaa9f55: Update dependencies: `@ankhorage/ankh`.

## 0.8.94

### Patch Changes

- a30cd94: Update dependencies: `@ankhorage/contracts`.

## 0.8.93

### Patch Changes

- fccbab6: Update dependencies: `@ankhorage/ankh`.

## 0.8.92

### Patch Changes

- 848bd64: Update dependencies: `@ankhorage/ankh`.

## 0.8.91

### Patch Changes

- c7e7ba7: Update dependencies: `@ankhorage/contracts`.

## 0.8.90

### Patch Changes

- 74f04fd: Update dependencies: `@ankhorage/ankh`.

## 0.8.89

### Patch Changes

- a667253: Update dependencies: `@ankhorage/contracts`.

## 0.8.88

### Patch Changes

- d733ef4: Update dependencies: `@ankhorage/contracts`.

## 0.8.87

### Patch Changes

- 58c5452: Update dependencies: `@ankhorage/ankh`.

## 0.8.86

### Patch Changes

- 2ca3e23: Update dependencies: `@ankhorage/contracts`.

## 0.8.85

### Patch Changes

- 42e8125: Update dependencies: `@ankhorage/ankh`.

## 0.8.84

### Patch Changes

- 059408f: Update dependencies: `@ankhorage/contracts`.

## 0.8.83

### Patch Changes

- dbd0fb6: Update dependencies: `@ankhorage/contracts`.

## 0.8.82

### Patch Changes

- 0fed190: Update dependencies: `@ankhorage/ankh`.

## 0.8.81

### Patch Changes

- 6487c1a: Update dependencies: `@ankhorage/contracts`.

## 0.8.80

### Patch Changes

- e685ab6: Update dependencies: `@ankhorage/ankh`.

## 0.8.79

### Patch Changes

- 59f0b45: Update dependencies: `@ankhorage/contracts`.

## 0.8.78

### Patch Changes

- 7ddb4e6: Update dependencies: `@ankhorage/ankh`.

## 0.8.77

### Patch Changes

- d66e2b7: Update dependencies: `@ankhorage/contracts`.

## 0.8.76

### Patch Changes

- 15d0a62: Update dependencies: `@ankhorage/ankh`.

## 0.8.75

### Patch Changes

- dce6b7f: Update dependencies: `@ankhorage/contracts`.

## 0.8.74

### Patch Changes

- 4ecbfa0: Update dependencies: `@ankhorage/contracts`.

## 0.8.73

### Patch Changes

- 18213ae: Update dependencies: `@ankhorage/ankh`.

## 0.8.72

### Patch Changes

- 89e11fe: Update dependencies: `@ankhorage/ankh`.

## 0.8.71

### Patch Changes

- 54b0f0f: Update dependencies: `@ankhorage/contracts`.

## 0.8.70

### Patch Changes

- ba00597: Update dependencies: `@ankhorage/ankh`.

## 0.8.69

### Patch Changes

- c5a75e0: Update dependencies: `@ankhorage/contracts`.

## 0.8.68

### Patch Changes

- dd6122a: Update dependencies: `@ankhorage/ankh`.

## 0.8.67

### Patch Changes

- b553511: Update dependencies: `@ankhorage/contracts`.

## 0.8.66

### Patch Changes

- 01cac1c: Update dependencies: `@ankhorage/ankh`.

## 0.8.65

### Patch Changes

- 85d8dea: Update dependencies: `@ankhorage/contracts`.

## 0.8.64

### Patch Changes

- 14c3fc2: Update dependencies: `@ankhorage/contracts`.

## 0.8.63

### Patch Changes

- 15d0423: Update dependencies: `@ankhorage/contracts`.

## 0.8.62

### Patch Changes

- 2d75978: Update dependencies: `@ankhorage/ankh`.

## 0.8.61

### Patch Changes

- dc70a91: Update dependencies: `@ankhorage/ankh`.

## 0.8.60

### Patch Changes

- 1fd0d5a: Update dependencies: `@ankhorage/contracts`.

## 0.8.59

### Patch Changes

- 18ec9eb: Update dependencies: `@ankhorage/ankh`.

## 0.8.58

### Patch Changes

- 56c7535: Update dependencies: `@ankhorage/contracts`.

## 0.8.57

### Patch Changes

- 5d7565e: Update dependencies: `@ankhorage/ankh`.

## 0.8.56

### Patch Changes

- 603f248: Update dependencies: `@ankhorage/contracts`.

## 0.8.55

### Patch Changes

- 729f7da: Update dependencies: `@ankhorage/ankh`.

## 0.8.54

### Patch Changes

- a46b38d: Update dependencies: `@ankhorage/contracts`.

## 0.8.53

### Patch Changes

- 93936b1: Update dependencies: `@ankhorage/ankh`.

## 0.8.52

### Patch Changes

- d40f2cc: Update dependencies: `@ankhorage/contracts`.

## 0.8.51

### Patch Changes

- 8fca8db: Update dependencies: `@ankhorage/contracts`.

## 0.8.50

### Patch Changes

- a059625: Update dependencies: `@ankhorage/ankh`.

## 0.8.49

### Patch Changes

- 95f509d: Update dependencies: `@ankhorage/contracts`.

## 0.8.48

### Patch Changes

- 71f5002: Update dependencies: `@ankhorage/ankh`.

## 0.8.47

### Patch Changes

- 9bae1ef: Update dependencies: `@ankhorage/contracts`.

## 0.8.46

### Patch Changes

- 7bf580c: Update dependencies: `@ankhorage/ankh`.

## 0.8.45

### Patch Changes

- 4ef21c9: Update dependencies: `@ankhorage/contracts`.

## 0.8.44

### Patch Changes

- 856453f: Update dependencies: `@ankhorage/ankh`.

## 0.8.43

### Patch Changes

- 4eb3299: Update dependencies: `@ankhorage/ankh`.

## 0.8.42

### Patch Changes

- c9b8314: Update dependencies: `@ankhorage/contracts`.

## 0.8.41

### Patch Changes

- d827f30: Update dependencies: `@ankhorage/ankh`.

## 0.8.40

### Patch Changes

- 5a10a51: Update dependencies: `@ankhorage/contracts`.

## 0.8.39

### Patch Changes

- abaec9f: Update dependencies: `@ankhorage/ankh`.

## 0.8.38

### Patch Changes

- e3b369f: Update dependencies: `@ankhorage/contracts`.

## 0.8.37

### Patch Changes

- 5003ae4: Update dependencies: `@ankhorage/ankh`.

## 0.8.36

### Patch Changes

- f449b99: Update dependencies: `@ankhorage/contracts`.

## 0.8.35

### Patch Changes

- bf7f8ee: Update dependencies: `@ankhorage/ankh`.

## 0.8.34

### Patch Changes

- b6099a3: Update dependencies: `@ankhorage/contracts`.

## 0.8.33

### Patch Changes

- 5586ca3: Update dependencies: `@ankhorage/ankh`.

## 0.8.32

### Patch Changes

- 1c1fe69: Update dependencies: `@ankhorage/ankh`.

## 0.8.31

### Patch Changes

- 2aa314a: Update dependencies: `@ankhorage/contracts`.

## 0.8.30

### Patch Changes

- a76f96f: Update dependencies: `@ankhorage/contracts`.

## 0.8.29

### Patch Changes

- a8a929a: Update dependencies: `@ankhorage/ankh`.

## 0.8.28

### Patch Changes

- 0b36705: Update dependencies: `@ankhorage/contracts`.

## 0.8.27

### Patch Changes

- ce9a5c7: Update dependencies: `@ankhorage/ankh`.

## 0.8.26

### Patch Changes

- ef88d7e: Update dependencies: `@ankhorage/contracts`.

## 0.8.25

### Patch Changes

- 977db56: Update dependencies: `@ankhorage/contracts`.

## 0.8.24

### Patch Changes

- bf62b3a: Update dependencies: `@ankhorage/ankh`.

## 0.8.23

### Patch Changes

- ac52cf0: Update dependencies: `@ankhorage/contracts`.

## 0.8.22

### Patch Changes

- 345a740: Update dependencies: `@ankhorage/ankh`.

## 0.8.21

### Patch Changes

- b99ac37: Update dependencies: `@ankhorage/contracts`.

## 0.8.20

### Patch Changes

- 6540382: Update dependencies: `@ankhorage/ankh`.

## 0.8.19

### Patch Changes

- cc119ba: Update dependencies: `@ankhorage/utility`.

## 0.8.18

### Patch Changes

- 784a5b1: Update dependencies: `@ankhorage/utility`.

## 0.8.17

### Patch Changes

- a19b1ca: Update dependencies: `@ankhorage/utility`.

## 0.8.16

### Patch Changes

- 2bd9073: Update dependencies: `@ankhorage/contracts`.

## 0.8.15

### Patch Changes

- a32d80b: Publish the canonical APM capability catalog and synchronize package metadata.

## 0.8.14

### Patch Changes

- be92535: Preserve actionable staged package-manager diagnostics when native plan reinspection cannot produce a complete supported lock graph.

## 0.8.13

### Patch Changes

- dd40130: Update dependencies from Renovate pull request #71.

## 0.8.12

### Patch Changes

- d5efdf5: Remove the status composition dependency cycle.

## 0.8.11

### Patch Changes

- 0e4db71: Update dependencies from Renovate pull request #68.

## 0.8.10

### Patch Changes

- 5cd7d4a: Update Ankhorage dependencies: `@ankhorage/utility`.

## 0.8.9

### Patch Changes

- 51f1543: Do not plan installation repair for intentionally absent optional transitive packages.

## 0.8.8

### Patch Changes

- d521b1c: Resolve explicit dependency target sources through their manager-native lock identities instead of serialized global status IDs.

## 0.8.7

### Patch Changes

- a3f1735: Accept Bun text `bun.lock` versions 1 and 2 during status and staged plan reinspection so native Bun 1.4.2 resolution output remains plannable.

## 0.8.6

### Patch Changes

- 7a0fb88: Preserve Bun optional dependency path semantics so frozen-install verification requires packages reached by mandatory paths while allowing optional-only subtrees to remain absent.

## 0.8.5

### Patch Changes

- 4e5ddfa: Treat Bun lock entries excluded by current OS or CPU constraints as validly absent install evidence.

## 0.8.4

### Patch Changes

- 5a3a09a: Exclude the Yarn install-root workspace importer from materialized dependency package evidence while retaining it for direct dependency resolution.

## 0.8.3

### Patch Changes

- cfd2edf: Resolve reviewed direct dependency targets exactly in disposable native staging while preserving the reviewed manifest range.

## 0.8.2

### Patch Changes

- 23502ea: Fix automatic safe dependency updates when status package IDs are qualified by their install root.

## 0.8.1

### Patch Changes

- c2d1e3e: Re-read and revalidate the durable operation journal after acquiring the recovery lock. Preserve completion and step progress committed by another caller, reject missing or replaced operation state before effects, and always release the acquired lock if the authoritative read fails.

## 0.8.0

### Minor Changes

- a298a28: Inspect nested hoisted Bun package instances and dependency edges by their lockfile placement. Deduplicate registry lookups, bound their concurrency and support realistic dependency graphs while preserving explicit budget and unknown-evidence semantics.

## 0.7.0

### Minor Changes

- 522993d: Expose the canonical Node project-writer lock adapter so trusted hosts can serialize their mutations with APM apply operations.

## 0.6.0

### Minor Changes

- efa561b: Expose owner-aware Node update composition and exact npm extension artifact identity resolution for package-owned update integrations.

## 0.5.0

### Minor Changes

- cf29562: Add durable apply, interruption recovery, and verification for reviewed update plans, including executable plan schema v2 steps, project writer locking, journaled resume semantics, scoped rollback snapshots, native package-manager execution, and real `apm apply` / `apm verify` commands.

## 0.4.0

### Minor Changes

- 8f1bd4d: Add deterministic, reviewable update planning with native package-manager staging, exact saved-plan evidence, bounded package-owned fixed-point resolution, migration/projection ordering, and the real `apm plan` command.

## 0.3.0

### Minor Changes

- aa5f54b: Add the package-owned update protocol, including public migration/projection types, descriptor validation, deterministic migration-path resolution, and trusted extension execution boundaries.

## 0.2.0

### Minor Changes

- 42cea12: Expand `status` into evidence-based dependency, lockfile, installation, registry availability, host, projection, and migration reporting with explicit incomplete states across supported npm, pnpm, Yarn, and Bun inspection modes.

## 0.1.0

### Minor Changes

- 0997170: Initialize the standalone APM package with a headless status boundary, Node composition, CLI and Ankh provider, explicit bootstrap support limits, and canonical Ankhorage repository tooling.
