# Noteboard S13 implementation plan

**Goal** Prepare a reliable Vietnamese personal board and separately assess classroom and full parity release.

**Architecture** Keep local Dexie receipts and .teachboard archives independent of Fastify sessions. Keep the Vite public entry light. Retain server projections, private R2 and additive Neon migrations.

**Tech Stack** Node 24.19, npm 11.17, React 19, Vite 8, TypeScript, Playwright, PostgreSQL.

**Spec** S13 execution brief, ../feature-parity-matrix.md and ../testing-strategy.md, 22 December 2026.

## Baseline and gaps

Clean 90e7979 S12 is one commit beyond origin/codex/s11-live-quiz and two beyond origin/main ff55661. Tests and docs are locally ignored. Preserve private config. S01–08 cover ink, pages, PDF, restricted Office, math, passive resources, recovery and offline. S09–11 add accounts, rooms, gallery, private media, quiz and prediction. S12 adds durable tutor jobs, teacher review, peer moderation, XLSX and deletion through migration 011. Last hosted report says 008. Verify independently.

The public split headline, product window and tabs omit critical onboarding and privacy answers. Reframe the page around real board captures and direct teacher and student paths. Audit dense toolbar overflow and panel focus against S09.5. TutorSetup mixes model selection and teaching decisions and consent may survive edits. Separate configuration, approval, mobile answers and reviewed results. Never enable paid inference. Check denial, late completion, grading and retention before rollout. N06 missed at 20 x 60. Watch ink, heap, PDF decode and public JS separately.

## Ordered execution and exit checks

- [x] A P0 audit remote metadata, roles, migration ledger, build flags and S12 boundaries. Preserve initial state, progress and evidence under docs/release. No hosted mutation during discovery.
- [ ] B P0 after A run tests/s12/disposable-db.mjs and unit suites. Reproduce defects with targeted red tests. Fix private projection, durable writes, scoring or job issues where demonstrated. Verify deletion, stale access, rollback and retry with synthetic actors only.
- [ ] C P1 after A extend tests/e2e/parity-release.spec.ts across recovery, import, maths, isolated resources and gated classroom flows. Check real state and denial. Exercise existing S08–12 suites. No fixture claims about Google, R2 or model quality.
- [x] D P1 after A improve src/site/classroom/s12. Bind approval to current content, present provider and limits honestly, support accessible math, verified photo text and teacher release. Run provider-off and fixture browser modes, check phone and desktop.
- [ ] E P2 after A–B refine src/app/Toolbar.tsx and existing styles. Verify page rail, compact icons, keyboard, scratch isolation and overflow at 390/768/1024/1280/1440/1920. Review screenshots with stored S09.5 specifications.
- [x] F P2 after A–B redesign src/site/LandingPage.tsx, header, showcase styles and metadata. Show actual board, documents, maths, QR workflow and limitations. Check /app, /classroom, missing route, menu, FAQ, reduced motion, responsive screenshots and axe. Keep editor out of public JS.
- [ ] G P3 after C–F measure production build, N01–08 and tests/performance/classroom.ts against safe local resources. Check npm audit, license boundaries, typechecks, offline recovery and privacy. Record gaps, avoid hosted load.
- [ ] H after G reconcile all 42 IDs in parity-evidence.md, roadmap and status. Use git diff --cached --check and inspect staged content before small commits. Preserve historical ignored docs and fixtures. Publish only through an authorized compatible path.

## Release checklist and recovery

Require passing build, unit, database, synthetic multi-user E2E, replay, private media and deletion gates. Require reviewed performance, accessibility, physical device and backup evidence. Keep F41, .nbink, executable HTML, GeoGebra, legacy equations and paid quality unresolved until demonstrated. For preview verify branch and protection, match backend flags and API origin, test routes and PWA. Before production require a tested recovery point and migration review, backend first with features disabled, apply additive migrations under owner, verify runtime RLS, then client. Roll back both to last compatible artifacts and disable new flags, preserve data and migrations. Never overwrite a local lesson. See runbook.md and release-checklist.md for evidence required before promotion.
