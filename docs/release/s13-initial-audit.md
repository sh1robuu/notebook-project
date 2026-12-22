# S13 initial audit · 22 December 2026

Clean codex/s12-ai-assessment at 90e7979. No upstream or remote S12 branch. origin/main ff55661, remote S11 03aed7f. New branch codex/s13-release-hardening. Node 24.19.0, npm 11.17.0. Vite, React, Fastify, pg, Dexie, Workbox. npm scripts cover build/typecheck/classroom operations. Tests and historic reports ignored by default.

|Boundary|Status|Evidence|
|---|---|---|
|S12 F37–39|LOCALLY_VERIFIED subset|256 unit, 11 disposable HTTP/SQL tests, 001–011 repeat, tmp/s13/unit.log and db.log. Teacher reference approval, progression, scoped reports, manual override, peer grades and retry-safe cleanup in server/ai, assessment and rooms.|
|External model|BLOCKED|No provider configured here. Production transport disabled, synthetic evaluation requires approved corpus and budget. No provider invocation.|
|S11|HOSTED_VERIFIED versions|tmp/s13/host.log. Canonical Vercel READY dpl_F92hAyEnUDBkdaU1ThYGFwKbZNzv and live Render both 03aed7f. /, /app, /join, /classroom 200, missing page 404, both readiness paths 200. Historical functional evidence in ../verification/s11/online/results.md.|
|Neon|HOSTED_VERIFIED metadata|Read-only transactions. 008, all eight ledger hashes match. Runtime neither superuser nor BYPASSRLS. 31 of 36 classroom-prefixed tables force RLS. Owner privileged.|
|S13|IMPLEMENTED plan|Live legacy identity, tutor consent risks, classroom latency, device, recovery and private R2 evidence gaps. No PRODUCTION_ACCEPTED phase. F41 NOT_IMPLEMENTED, reference unknown.|
