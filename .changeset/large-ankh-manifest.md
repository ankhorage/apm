---
'@ankhorage/apm': patch
---

Plan updates for projects with a large `ankh.config.json`. APM no longer reads that file while inspecting a project, so it cannot make dependency evidence incomplete.
