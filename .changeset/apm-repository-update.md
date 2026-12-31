---
'@ankhorage/apm': patch
---

Add `updateRepositoryProjectAsync` (`./node`): build one dependency update candidate for a single
repository with the latest published versions allowed by the canonical Renovate policy, lockfile
update, Devtools synchronization and a patch Changeset when published declarations change.
