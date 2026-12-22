# S13 release checklist · 22 December 2026

Personal board remains a candidate. Classroom promotion and full reference acceptance are blocked. Evidence paths are relative to `tmp/s13/` unless otherwise specified.

- [x] Candidate `a93685c` pushed on `codex/s13-release-hardening`. `final-build.log`, `type.log`, `server-build.log`, `audit.json` and `preview.log` checked. Production 03aed7f retained.
- [x] Synthetic SQL and HTTP tests including migration repeat, denied requests, budget and late completion. See `regress.log`, `db.log`, `reopen.log` and `final-suite.log`.
- [x] Recover acknowledged local edits, restore archive and exercise offline workers. Check `recovery.log`, `current-offline.log` and `install4.log` together. The older comparison build lacks a math disclosure used by the first offline test. The current build passed that case separately. Update waiting, invalid asset rejection and isolated native install passed. Headless standalone rendering remains unverified.
- [x] Inspect six landing widths and editor controls. See [landing](landing-evidence.md), [editor](editor-evidence.md) and [tutor](tutor-evidence.md).
- [ ] Recheck ink frame budget, whole-app accessibility and real pen, tablet, camera and virtual keyboard on representative hardware.
- [ ] Remove the database queue bottleneck while preserving authorization, ordering and revocation. Verify synthetic load in isolation then repeat on authorized staging.
- [ ] Authenticate to preview. Check protected routes and headers, OAuth, Render and Neon compatibility, SSE, private R2 deletion, signed grant expiry and restore in staging. See [runbook](runbook.md).
- [ ] Keep external AI disabled until approved synthetic evaluation, pricing, budget enforcement, retention and human review pass. No real learner input.
- [ ] Resolve reference unknowns before any parity claim. Reconcile [limits](known-limits.md) and [evidence](parity-evidence.md).
- [ ] Review backup, rollback and deployment identity. Confirm operations ownership, run post-deploy smoke checks on actual released commits and restore prior compatible services if any gate fails.
