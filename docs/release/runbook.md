# S13 recovery and rollout

## Restore a personal lesson

Preserve the browser profile. Close competing writer tabs. Never clear origin data as a troubleshooting step. Download the current .teachboard first. In a separate profile select the saved archive, review validation, then open the checked lesson. Verify title, pages, handwriting, scratchpad, equations and asset counts, reload and compare. Stop on missing assets, corrupt input or quota failure. Keep the original. Only a completed local transaction is recoverable. A downloaded archive is independent of browser eviction and room deletion.

## Hosted recovery

The 22 December read-only Neon project query matched the configured endpoint and reported PostgreSQL 18 and 21,600 seconds of history. Treat six hours as the observed window. The SQL ledger matches 001–008. No hosted restore or independent R2 backup was demonstrated. A PostgreSQL recovery point does not restore media bytes. Historical private storage checks cannot establish current lifecycle or replication. Recovery time and data loss bounds are unmeasured.

1. Pause writes and cleanup using the service maintenance procedure. Record UTC incident time, last good revision and deployment IDs. Preserve logs without student data. Recheck the project's actual available history immediately.
2. With an authorized Neon operator, restore a separate isolated branch at a good point. Never overwrite the live source. Keep scheduled jobs, external AI and public routes disabled. Use the owner for schema checks and a restricted runtime for denial tests.
3. Compare migration hashes, room revisions and replay cursors, accepted answers, participant ownership, grades, privacy, pending jobs, grants, cleanup queue and tombstones. Reapply later deletion and revocation records before any access. Never redeliver a paid job merely because a receipt is missing.
4. Have the R2 operator inventory private object versions and backups against the SQL manifest. Restore only permitted matching bytes into an isolated private prefix. Check length, digest, type and unauthorized reads. Quarantine unmatched rows. Without a verified copy, report missing media. Do not silently resurrect deleted material.
5. Rehearse synthetic upload, revoke, delete and retry before a reviewed cutover. Document elapsed recovery time and unrecoverable writes. Use scoped provider credentials outside the repo. Production restore, new paid resources and credential changes need separate authorization.

## Deployment and rollback

Run the [checklist](release-checklist.md) first. Keep S12 off on S11. Review migrations 009–011 including revocation semantics and rehearse twice on disposable PostgreSQL. Verify schema compatibility before enabling traffic. Deploy compatible Fastify with features disabled, check ready, HTTPS origin, Google callback, restricted role and media. Enable matching frontend flags only after API proof. Use synthetic rooms on authorized staging. Check SSE, reconnect, upload, deletion, cache headers and offline upgrade.

On regression disable new entry points, stop new writes and recover the compatible frontend and backend pair. S11 baseline 03aed7f uses 008. Verify compatibility with any newer schema before routing back. Preserve SQL and R2, reconcile queued cleanup and check smoke paths. Do not drop migrations or silently reset offline profiles.
