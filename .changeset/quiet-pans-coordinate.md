---
'@ankhorage/apm': patch
---

Add `apm update 'ankhorage/*'` and `apm update <pkg_name>`: one coordinator updates the configured
repositories bottom-up, merges one grouped dependency pull request per repository under the trusted
automerge rules and verifies each npm release before its consumers proceed.
