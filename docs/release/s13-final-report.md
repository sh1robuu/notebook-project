# Noteboard S13 release report · 22 December 2026

## A. Executive summary

**RELEASE CANDIDATE — BLOCKERS REMAIN**

The personal board passed the exercised lesson, offline and crash paths. Dense ink, accessibility and physical devices remain open. Classroom fails the scale target. Full reference acceptance remains blocked. Production stayed on S11.

## B. Repository

Branch `codex/s13-release-hardening` and application candidate `a93685c` pushed to origin. Started from clean `90e7979`. Only release records remained to commit at report preparation. No main or production promotion. Vite and Vercel serve the client, Render runs Fastify and Neon stores classroom records. See [audit](s13-initial-audit.md).

## C. Skills

[Installed skills and individual outcomes](s13-skill-usage.md) cover planning, React, design, accessibility, test-driven debugging, security, Playwright, performance and verification.

## D. Landing

Vietnamese identity, real editor capture, six feature tabs, teacher and student paths, eight FAQs and responsive navigation. Some secondary images reuse earlier captures. Widths 320–1440 passed without horizontal overflow. Two automated accessibility scans returned zero violations. Local images in `.taste-skill/landing/`. Public entry 79.19 kB gzip, editor chunk 782.59 kB gzip. Build warnings remain for chunk size, tldraw dynamic import and local NODE_ENV. No hosted Web Vitals claim. [Landing review](landing-evidence.md).

## E. Editor

Retained page rail, document geometry and separate scratchpad. Improved palette visibility, icon differentiation, focus return and nested dismissal. Fixed delayed autofocus splitting Vietnamese paragraphs. Used the S09.5 review because the original screenshot was unavailable. [Editor evidence](editor-evidence.md) and `tmp/s13-editor/multi-green.log`.

## F. Tutor and assessment

Edits invalidate prior reference approval. Replacement photos clear stale transcription. Multiline math, teacher review and results, provider availability and remaining request counters were exercised. Teacher-only criteria, manual grades, moderated feedback, release and XLSX are covered. Local reservations denied requests 21 per room, 41 per teacher and 121 globally in the configured test. No currency cap, live model run, OCR accuracy or quality result. [Tutor evidence](tutor-evidence.md).

## G. Parity

[All 42 decisions](parity-evidence.md) distinguish reference evidence and partial coverage. F41 simultaneous editing is unimplemented and unresolved. [Limits](known-limits.md) include .nbink, Office fidelity, executable HTML and independent devices.

## H. Test outcomes

Evidence in `tmp/s13/` unless indicated. Independent suites overlap. No aggregate pass percentage.

|Check|Result|
|---|---|
|Build and unit|Production build and client/server type checks passed. 256 unit tests and one geometry test passed. npm audit returned zero known findings.|
|Database and authorization|11 S12 tests passed, including migration repeat, cleanup retry and late jobs. 37 security and API regressions passed after correcting a stale assertion. Migration 011 revokes old sessions even after reopening.|
|Browser|7 integrated cases passed in 58.6 s. Three S11 cases passed. Both S12 modes passed 3 with 1 inapplicable skip each. Two focused editor tests and five post-fix text cases passed. See final-suite.log, s11.log and linked reviews. No exhaustive rerun of historical suites.|
|N01 frame budget|10,000 strokes, 100 samples each. Traced dispatch CPU p95 0.298 ms. Frame interval p95 27.9–34.5 ms misses 16.7. Headless timing, no calibrated 60 Hz pen. See docs/verification/s02/performance.json.|
|N02 geometry|120 transforms, five DPR values, max error 1.46e-11 world units.|
|N03 durable save|Four IndexedDB completion observations 194.5–497.6 ms. Below 1 s in this sample only.|
|N04 startup and PDF|Blank 411–904 ms. 100 pages, 49,135,359 bytes, usable in 1.292–1.320 s. 100-page export 785 ms. See pdf2.log and performance-raw.json.|
|N05 memory|Ten open/close cycles. Used heap 74.7 to 63.4 MB, no worker left at each close. Listener count 817 to 874 between open snapshots warrants longer profiling.|
|N06 scale|Failed. Local PostgreSQL 18.6, simulated 100 ms RTT, 20 rooms of 60 plus teachers. Quiz and prediction acknowledgement p95 27.20 and 28.96 s. Final teacher view after each room acknowledgement p95 28.42 and 37.05 s against 2 s. Peak 2,384 waiters on 12 connections. All 1,220 streams held. Concurrent development activity limits comparability. See activity-load-20x60.json.|
|N07 access|Keyboard and scoped axe checks passed. Full device, assistive technology and WCAG 2.2 review open.|
|N08 recovery|One process kill preserved acknowledged revision, checksum, title and stroke. Current offline test passed separately from three update and install checks. See recovery.log, current-offline.log and install4.log.|

## I. Deployment

[Protected preview](https://notebook-project-5j7vqbapo-sh1robus-projects.vercel.app) READY at a93685c. Six routes returned SSO redirects. [Production](https://noteboardbymaikhuyen.vercel.app) and [Render](https://noteboard-29bo.onrender.com) both 03aed7f. Initial readiness HTTP 200. Post-push probes returned HTTP 429 on both routes. One further read-only check returned noteboardbymaikhuyen.vercel.app HTTP 429 (text/html; charset=UTF-8) and noteboard-29bo.onrender.com HTTP 429 (text/html; charset=UTF-8). Verify readiness from the authorized service monitor before any rollout. Neon 008 verified, six hours of history. No S13 hosted R2 or live AI test.

## J. Blockers

|Severity|Cause and evidence|Next action and owner|
|---|---|---|
|P0 rollout|Hosted 008 behind local 011. Six SSO redirects. No hosted R2 restore proof.|Service owner supplies staging access. Engineering rehearses recovery and verifies migrations, scope and private cleanup there.|
|P1 capacity|N06 queue and teacher visibility failure|Engineering profiles pool contention, bounds polling and rechecks revocation under contention before repeating load.|
|P1 usability|N01 dense scene and incomplete N07 device coverage|Engineering profiles rendering. QA needs pen and tablet hardware, camera, real test account and assistive technology.|
|P1 model release|Synthetic tutor only|Keep disabled. Budget and privacy approval required before external testing.|
|P2 parity|Unknown formats and F41|Product owner provides reference fixtures or decides scope before parity claims.|

## K. Decision

**RELEASE CANDIDATE — BLOCKERS REMAIN**. No production promotion.

## L. Next actions

Resolve the measured performance failures and device checks, rehearse protected staging recovery and verify authenticated journeys. Follow [release checklist](release-checklist.md) and [runbook](runbook.md). Keep AI and parity decisions independent.
