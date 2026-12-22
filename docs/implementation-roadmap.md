# Teaching whiteboard implementation plan

S13 release hardening is in progress on `codex/s13-release-hardening`. Production remains S11 `03aed7f` with Neon 008. S12 remains local with external AI disabled. See [S13 evidence](release/parity-evidence.md) for all 42 decisions. Earlier milestone descriptions and plans below are historical.

S08 adds the local lesson library, save receipts, per-lesson ownership, portable backup, offline updates, settings and help. The [S08 audit](personal-release-audit.md) and [release checklist](release-checklist.md) record exact verification and remaining gates. S09 authentication and room behavior remain in use in the current hosted S10 checks; physical and operating gates retain their stated scope.

S07 has a verified restricted release on 9 November 2026, committed as 57c6348 and deployed to the production alias with 21 passing HTTPS acceptance cases. It adds native source-backed local materials, passive HTML companions, a declared numeric control, static export fallbacks and manual Predict–Observe–Explain rounds. Full S07 acceptance remains open because isolated GeoGebra execution/state and authored HTML JavaScript/modules are blocked. Verification and release outcomes are recorded in [S07 results](verification/s07/results.md), with the contract in [S07 decision](decisions/s07-interactives.md). All 42 feature contracts remain in scope.

S06 is complete for its declared mathematical subset on 9 November 2026: implementation, verification, source-only commit b2f5648, main push, Vercel deployment and actual HTTPS tests passed. Function graphs, restricted exact variation tables and the scientific calculator are integrated with native source-backed math objects. [S06 decision](decisions/s06-mathematics.md) defines the grammar, supported proofs and limits. [S06 verification](verification/s06/results.md) records current test, performance and deployment outcomes.  All 42 tracked features remain in scope. Physical-device, Word/MathType fidelity, authenticated reference and inherited N01/N05 acceptance gates retain their recorded status.

Current scope includes all 42 feature contracts. The owner uses the deployed app personally. Whiteboard-first describes the implementation order. S05 and S05A provide documented subsets, and S06 adds F19–F21. Older milestone counts and gates below remain historical evidence. S10 included classroom workflows and the S09.5 interface, with acceptance gaps recorded in [S10 verification](verification/s10/results.md).

## Historical implementation authority (S05)

The supported S05 implementation is integrated into the existing whiteboard/PDF/scratchpad application. Local OOXML/OMML, semantic terminal editing, native compilation/recompilation, anchors/reflow, reveal, immutable sources, migrations and raster-backed Word presentation exports are implemented. 105 unit tests and all 142 full-suite browser tests pass; build/typecheck pass. The final 5 November production run checks the large corpus in 891–1,183 ms and compiles it in 936–2,228 ms. Ten-cycle retained main-realm heap grows 10.934%, so N05 fails its threshold and remains open; the initial 4 November evidence is separately retained. Exact editable MathType, Word-layout, physical-device, reference and production-license gates remain unresolved. [S05 results](verification/s05/results.md), [compatibility](verification/s05/compatibility.md), [performance](verification/s05/performance.md), [review](verification/s05/review.md), [decision](decisions/s05-word-teaching.md).

## Historical S04 implementation authority

The explicit S04 request supersedes the historical stop-before-S04 handoff. S04 PDF teaching/export implementation is desktop-verified for the declared corpus: 44 unit tests, 114 full-suite browser tests and the real 100-page production benchmark pass. Existing S01–S03 hardware, N01–N05 and licensing gates are not waived. [S04 decision](decisions/s04-pdf-teaching-export.md), [verification](verification/s04/results.md).

> S05A adds the bounded PPTX teaching subset documented below. Exact editable MathType parity, the Word-layout oracle, physical devices, inherited N01, N05 retention and production licensing remain open. [S05 evidence](verification/s05/results.md) and [S05A evidence](verification/s05a/results.md)

**Goal:** Deliver the complete production web application with all documented reference features, implementing the whiteboard foundation before dependent workflows.

**Architecture:** TypeScript/React with tldraw drawing records/history inside a versioned lesson envelope, transactional Dexie persistence and lazy document/math/interactive modules. Semantic documents/assets belong to the app; avoid a second canonical stroke model/history. Add the modular backend in the required classroom slices.

**Current root stack:** React/DOM 19.3.1, Vite 8.3.5, TypeScript 7.0.2, tldraw/tlschema 5.6.0, Dexie 4.4.7, fflate 0.8.3, KaTeX 0.19.1, DOMPurify 3.4.17, @tiptap/core 3.32.2, @tldraw/validate 5.6.0; Playwright 1.64.1. S04 adds PDF.js 6.4.299, @cantoo/pdf-lib 2.11.1 and svg-pathdata 9.0.0; Node ≥24.14.0. S05 adds @xmldom/xmldom 0.9.12 (MIT) and docx-preview 0.4.1 (Apache-2.0) for bounded semantic import and isolated opt-in source preview. Pandoc remains an isolated GPL/payload comparator; MTEF and Word fidelity gates stay open. S05A provided bounded PPTX support and S09 added hosted classroom services. [S05 ADR](decisions/s05-word-teaching.md), [historical S00 evidence](decisions/s00-results.md).

**Spec:** [product requirements](product-requirements.md), [feature contracts](feature-parity-matrix.md), [architecture](technical-architecture.md), [design](design-system.md).

## Global constraints

- S01–S04 are the existing executable baseline. The S05 Word and S05A PowerPoint subsets have declared verification corpora. S00 remains an isolated lab. Full parity and the subsequent slices remain in scope.
- Whiteboard-first is implementation sequencing only. All documented reference features remain in final scope; no personal-only release is approved.
- Use original code, assets and archive format. Do not claim NBINK compatibility without evidence.
- V/D/U status is distinct from acceptance and implementation status. No placeholders accepted as completed features.
- Keep local source documents on the device; any future server-conversion or AI custody change requires explicit disclosure/decision.
- Apply N01–N08 and proposed limits from the requirements; benchmark changes must update the shared contract.
- No simultaneous board coediting/CRDT infrastructure until F41 is resolved. Do not call submissions coediting.
- Root dependencies are pinned for S01 development. Deployment/release commitment still requires license, compatibility, maintenance/security and device gates.

## Review focus

1. Pen+palm/capture-loss sequences must not move the board or change a revealed teaching block — S01 tests.
2. A killed tab, storage quota failure or schema upgrade must not lose previously acknowledged saves — S01/S08 tests.
3. Reflowing Word math/images and annotations must remain aligned and editable without silently dropping equations — S00/S05 tests.
4. Reconnect, renumbering and lock races must not duplicate/misroute a student's submission or expose answers — S09–S11 tests.
5. An imported simulation or provider response must not escape its permissions, exfiltrate secrets or resurrect deleted room data — S07/S12/S13 tests.

## File/module map and sequencing

```text
src/app/                         shell, routes, composed accessible controls
src/modules/board/               SDK adapter, geometry/input policies, structural commands
src/modules/workspace/           IndexedDB, journal, checkpoints, assets, archive, migrations
src/modules/documents/           shared semantic model, PDF/DOCX import and teaching layout
src/modules/math/                expression, plotting, variation, calculator, render
src/modules/interactive/         bundles, isolated host, runtime state and predictions
src/modules/classroom/           later client, room model, outbox and public projections
src/workers/                     bounded import, math and export processing
server/modules/                  later auth, rooms, quiz, assessment and AI
server/db/                       later migrations and least-privilege integration setup
tests/{unit,integration,e2e}/     behavior and real integration checks
tests/fixtures/                  authorized document, archive, math and hostile-input corpus
tests/performance/               reproducible named-device performance scenarios
```

Do not create every folder in S01. Each slice creates only files needed by its deliverable. S00's isolated `experiments/s00/` lab is not the production architecture. Rejected comparators and their dependencies must not be shipped into the product.

| Slice | Deliverable                                             | Dependencies / gate                                                                                             |
| ----- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| S00   | Executed architecture/integration feasibility record    | Environment-permitted work complete; external gates explicitly open in [results](decisions/s00-results.md)      |
| S01   | First working milestone: durable single-page ink        | S00 renderer/input/archive decision                                                                             |
| S02   | Editable objects, text, clipboard and command discovery | S01                                                                                                             |
| S03   | Pages, independent scratchpad and laser                 | S02                                                                                                             |
| S04   | PDF lesson plus trustworthy image/PDF export            | S03                                                                                                             |
| S05   | DOCX/math/terminal/reveal teaching                      | S00 converter gate, S04                                                                                         |
| S05A  | Bounded browser slide import and presentation           | Local geometry/build adapter selected; F42 and U18 remain open; uses S03 surfaces and S04 export                 |
| S06   | Graphs, supported variation tables and calculator       | S02; output integration S04                                                                                     |
| S07   | Isolated interactives and manual prediction             | S03/S06; licenses and sandbox gate                                                                              |
| S08   | Authoring-stage offline/recovery hardening              | S01–S07 and closure of required personal unknowns                                                               |
| S09   | Hosted identity, room and participant foundation        | S08; hosting/identity/retention decisions                                                                       |
| S10   | Classroom products, feedback and presentation           | S09; asset authorization proven                                                                                 |
| S11   | Live Quiz and phone predictions                         | S05/S09/S10; quiz reference inspection                                                                          |
| S12   | AI tutoring, rubric and peer assessment                 | S09–S11; credential/data-custody decision                                                                       |
| S13   | Release reliability and verified parity audit           | All required slices and unknown dispositions                                                                    |

S06 can follow S04 while S05 fidelity work is being resolved, but do not announce the authoring milestone as complete while required DOCX/math behavior remains blocked. Classroom hosting is a required later implementation stage, not a separate optional product or a reduction in scope. No calendar estimate is promised before S00 device/corpus evidence.

## Shared verification cycle

In every implementation task: add a behavior-focused failing test; run and inspect that failure; implement the smallest complete behavior; run the focused test; run relevant broader checks; inspect the working journey; review the change and commit a bounded slice when repository workflow permits. Do not create tests that only mirror implementation detail. Device experiments and documentation decisions use recorded evidence rather than artificial unit tests.

S01 root commands are `npm ci --ignore-scripts`, `npm run typecheck`, `npm test`, `npm run build` and the production benchmark command in the [README](../README.md). S09 adds real service integration tests. Historical lab commands run separately in `experiments/s00/`; see its [README](../experiments/s00/README.md). Lab passes do not establish product acceptance; each slice owns its F criteria and N targets.

## S00 — Feasibility and decisions: verified lab, external gates open

**Objective/functionality:** establish renderer/input fit and confront document, export and embed risks early; no production feature promised.

**Actual files:** [renderer](decisions/renderer.md), [document conversion](decisions/document-conversion.md), [storage/offline](decisions/storage-offline.md), [interactive licensing](decisions/interactive-licensing.md), [dependencies/security](decisions/dependencies-security.md), [results/readiness](decisions/s00-results.md); pinned `experiments/s00/` manifest/lockfile, fixtures, real browser/unit tests and raw results. No production root package or server.

**Interfaces / consumes / produces:** consumes this blueprint and authorized synthetic/sample corpus; produces documented renderer/converter decisions, exact supported versions, license status, hardware/browser baselines, and evidence for N01/N02/N04. No experiment-specific type leaks into production.

- [x] Preserve authenticated reference unknowns: no new access/capture pack was supplied. V/D/U remains unchanged.
- [x] Execute Konva/tldraw/Fabric/Excalidraw fixtures, repeated workloads and license/adaptation review; select tldraw for development with production license gate.
- [x] Run synthetic pressure, trusted mouse and trusted Chromium two-touch probes; record their limits.
- [ ] **External/device gate:** physical pen+palm/capture-loss, Windows high-DPI and iPad/Apple Pencil trials remain unavailable. N01/N02 device acceptance is not passed.
- [x] Run synthetic PDF/DOCX/OMML/MathML, source preservation, semantic edit/write/reopen, explicit unsupported-OLE detection and negative PPTX geometry/build preservation check.
- [ ] **Document parity gate:** valid MathType/MTEF/EMF/WMF/VML, Word clipboard, Word-reviewed layout/font corpus and actual slide renderer remain unresolved. Sentinel detection is not format support.
- [x] Exercise PDF vector-annotation reopen, 100-page tiny text PDF and isolated companion HTML ZIP restoration.
- [x] Validate real IndexedDB commit/reopen/rollback/failed migration, SDK snapshot restoration and offline cached production shell; actual quota/eviction/process-loss/update gates remain later acceptance work.
- [x] Review GeoGebra rights and package versions/licenses/maintenance/security. Keep licensing/fidelity gates and existing product limits; insufficient device/capacity evidence exists to revise them.

**Tests/evidence:** [lab README](../experiments/s00/README.md), [test log](../experiments/s00/results/final-tests.log), [benchmark summary](../experiments/s00/results/benchmark-summary.md), [fixture manifest](../experiments/s00/results/fixture-manifest.json), dependency audits, screenshots and exported artifacts. Failure logs are retained and explained in the results ADR.

**Status:** environment-permitted S00 work complete. The subsequent instruction authorized and produced S01 below. Production tldraw licensing gates deployment; physical/performance evidence gates S01 acceptance; MathType/PPTX/Pandoc/GeoGebra decisions gate dependent features. No full product/parity readiness is claimed.

## S01 — Durable single-page ink: first working implementation milestone

**Objective/functionality:** open a blank personal lesson, draw pen/highlighter/taps, pan/zoom, erase a stroke or segment, undo/redo, autosave, reload and export/reopen a minimal `.teachboard` file. Covers F02–F05/F10/F25 and base F26; no hosted account dependency.

**Implemented:** root manifest/lockfile/TypeScript/Vite; `src/app/{App,BoardScreen,Toolbar,LessonFiles,SaveStatus}.tsx`; `board/{engine,geometry,input-policy,input-guard,partial-eraser}.ts`; `workspace/{model,database,local-workspace,save-coordinator,archive-core,archive,archive.worker}.ts`. One native document/history; no competing stroke store. [Consequential deviations](decisions/s01-foundation.md).

**Actual interfaces:** `BoardEngine` named tool/style/history/camera/title actions, `subscribe/getSnapshot` derived UI state, `getLesson/restore`; `LocalWorkspace.open/save/restore/previousLesson/activatePrevious/close`. At S04 this used Lesson v4/archive2 with separate original PDFs; S05 now uses Lesson v5/archive3 and additive original Word sources/draft/compiled metadata. Save receipts follow fenced transactions. LessonSession composes both native surfaces and persisted view state; raw input, reading, laser and presentation remain transient. The historical S01 single-page and S03 v3 milestones below are superseded by the S04 storage ADR where applicable.

- [x] Implement versioned document-only SDK lesson envelope, validation and transaction-only durable receipt; test unsupported/malformed native schema and user attribution records.
- [x] Raise native limit to 20,000 shapes and run 10,000 ×100-sample workload. Enforce one logical page/surface ownership. Finite paper geometry/clipping belongs to S03, not an assumed property of the infinite SDK camera.
- [x] Execute geometry/history red-to-green tests: ≤0.01 numeric roundtrip, taps, transformed connected partial erasure, stacking and exact undo/redo branch behavior.
- [x] Execute synthetic pen/palm policy, touch/cancel/stale-input tests and actual renderer crash after acknowledged save. Physical quality remains unverified.
- [x] Integrate native SDK tools/history and missing teaching policies; save completed snapshots serially, report actual error/retry/read-only states.
- [x] Implement writer fencing, bounded manifest/SHA/schema validation, atomic restore, reachable previous lesson and explicit download-prepared status.
- [x] Run full automated checks/build and actual production measurements; retain raw evidence and corrected regressions. No Git repository/commit was created.
- [ ] Pass N01 large-scene frame budget, representative 50 MB N03 and N05 memory cycles; validate real quota/eviction and physical Windows/iPad checklist. A same-host lockfile install does not establish a clean-machine/device result.

**Tests:** `tests/unit/{geometry,input,archive,save-coordinator}.test.ts`, `tests/e2e/{whiteboard,input,archives,storage,accessibility}.spec.ts`, `tests/performance/ink.spec.ts`. [Results, exact commands, measurements and screenshots](verification/s01/results.md). Crash follows Saved acknowledgment, not a timeout.

**Status: partial acceptance.** The working application and environment-permitted automated verification exist. Acceptance still requires baseline physical Windows/iPad criteria and unchanged performance/reliability gates; N01 frame-budget work is explicitly unpassed. Production licensing independently blocks deployment. **The accepted S01 prerequisite remains unmet. The subsequent explicit S02 instruction authorized development on its passing functional baseline; it did not close the acceptance gates.** Do not treat this as full whiteboard parity or a personal-only release.

## S02 — Objects, text, clipboard and tools

**Objective/functionality:** F06–F09 and basic F29: selection/lasso, move/resize/rotate/duplicate/delete, core shapes/snapping/correction, rich text/math source, local images, safe clipboard and discoverable shortcuts.

**Implemented source:** `src/modules/board/{editing,clipboard,clipboard-html,recognition,EquationShape}.ts[x]`, `src/modules/media/`, `src/modules/math/render.ts`, workspace schema/validation and `src/app/{Toolbar,ObjectProperties,EquationDialog,ContextMenu,commands}.ts[x]`.

**Actual interfaces:** `EditingController` composes named native SDK operations, derived selection/property state and context-menu hit handling. `CommandRegistry` owns shortcut/menu dispatch and focus/composition guards. SDK selection, bindings and history remain authoritative. Native rich-text JSON, original local image bytes and editable equation source enter Lesson v2; no imported HTML DOM or bitmap math is canonical. [S02 decision](decisions/s02-editing.md).

- [x] Native rectangle/Shift/freeform crossing brush, grouping, rotated hit/transform, numeric alternatives, duplicate IDs and native undo/redo.
- [x] Rectangle/ellipse/triangle/pentagon/hexagon/line/arrow tools, arrow endpoint bindings, alignment, snapping control and explicit conservative straight-ink correction.
- [x] Native multiline formatted Vietnamese Unicode text, actual-caret paste, synthetic composition guards, editable KaTeX source and invalid-source recovery.
- [x] Local PNG/JPEG file/drop/paste, bounded HTML subset/mixed objects, checked source assets and permissions/failure handling.
- [x] Central shortcuts, relevant working menus and responsive contextual controls, with automated persistence/history/accessibility verification.
- [ ] Physical Telex/VNI, pen/touch/iPad and assistive-technology acceptance; full N01–N05 and production license gates.

**Tests and measurements:** [S02 results](verification/s02/results.md), reproducible `tests/unit/s02-*.test.ts`, `tests/e2e/s02-*.spec.ts` plus retained S01 regressions and production workloads under `tests/performance/`. Native Alt-drag is a crossing freeform brush, not a verified enclosed-polygon lasso. Arrow bindings are verified; line endpoint snapping and complete reference subject instruments remain unknown/unverified. Rounded rectangle is not exposed without supporting reference/design evidence. No full Word/RTF/MathType import is claimed.

**Status: implemented for development, partial acceptance.** Automated checks establish the documented Chrome subset. Physical Vietnamese IME is not inferred from synthetic events. The later explicit S03 instruction authorized continuation without waiving these acceptance gates. The historical S02 stop-before-S04 sequencing statement is superseded by the explicit S03–S05 instructions; its physical/device acceptance remains open.

## S03 — Pages, independent scratchpad and presentation

**Implementation:** [S03 ADR](decisions/s03-surfaces-pages.md). One native multi-page main editor and one independent lesson-level scratchpad editor; one atomic LessonSession save. Lesson v3 migrates v1/v2; ZIP manifest and Dexie physical schema stay v1. U04/U05 remain explicit unknowns.

- [x] Implement native add/previous/next/jump/count/duplicate/reorder/delete-confirm/final-page rules, stable IDs and native history.
- [x] Add white/dark/green finite paper, board/A4 orientation and original ink/image colors; preserve off-paper geometry.
- [x] Implement deliberately armed one-shot blank-page extension, cancellation and undo; no document extension.
- [x] Implement virtualized real SVG previews, idle invalidation, serial/cancellable generation and bounded Blob-URL cache.
- [x] Reuse S01/S02 tools on independent scratchpad; dock/hide/reopen, divider pointer/keyboard/numeric, separate history/camera, clear-confirm and deliberate reset.
- [x] Implement ephemeral laser/fade/reduced-motion and presentation/fullscreen restoration with separate manual hidden flags.
- [x] Add atomic two-store persistence, migration/ownership/source validation, active-surface shortcuts and aggregate capacity/history rollback.
- [x] Finish recorded automated/production-bundle verification and independent-review dispositions; exact status in current results.
- [ ] Execute physical-device/IME/browser acceptance and close inherited performance/license gates before production acceptance.

**Tests:** `tests/unit/s03-model.test.ts`, `tests/e2e/s03-*.spec.ts`, `tests/performance/surfaces.spec.ts`. S01/S02 regression coverage remains in the full suite. Current execution evidence is under `docs/verification/s03/`.

**Historical S03 handoff:** S04 was subsequently explicitly authorized. Its validated PDF source/paper and annotation/export contracts now extend the native page model; S01–S03 device/performance/license acceptance remains separate.

## S04 — PDF teaching and export

**Objective/functionality:** F14/F27: local PDF import, page views/text alternatives, aligned annotations, selected-area PNG and multipage PDF export with explicit content scope.

**Actual modules:** `src/modules/pdf/{sources,geometry,runtime,source-check,import,archive-validation,paths,export,export-editor}.ts/tsx`, two bounded PDF resource/writer workers, `PdfImport.tsx`, `PdfPage.tsx`, `ExportDialog.tsx`; additive workspace/archive migration.

**Actual interfaces:** `inspectPdf(file, signal, progress, password)`, `importedLesson(latestLesson, source, mode, viewport)` and `createExport(snapshot, options, passwords, signal, progress)`. Native editable annotations remain canonical; export uses detached stores and the complete PDF viewport matrix. [Architecture and alternatives](decisions/s04-pdf-teaching-export.md).

- [x] Add failing mapping, limits, cancellation, password, rollback and export tests; implement from observed failures.
- [x] Integrate lazy rendering, bounded cache, worker cancellation and password/error states.
- [x] Preserve stable native page/source ownership and separate editable annotation geometry; expose reading-mode source text.
- [x] Implement PNG scopes/layers and PDF composition with verified original-page embedding and disclosed native raster fallbacks.
- [x] Reopen actual exports in PDF.js, pypdf and Poppler; compare crop/rotation, text, mathematics, images and annotation placement.
- [x] Finish full regression verification (44 unit /114 browser), production N04/N05 measurements and fresh review; record physical-device gaps. The 49.1 MB corpus opens in 1.21–2.04 s, but DOM/listener retention leaves N05 open. No Git repository exists; no commit is invented.

**Actual tests/fixtures:** `tests/unit/s04-pdf.test.ts`, `tests/e2e/s04-{pdf,geometry,storage,archive,dash,export-cancel}.spec.ts`, `tests/performance/pdf.spec.ts`, `experiments/s04/`; nine synthetic fixture types including a real 100-page 49.1 MB image workload with no padding. [Exact evidence](verification/s04/results.md).

**Historical S04 status:** implemented and desktop-verified for its declared corpus. The subsequent explicit S05 request authorizes the Word extension below; the earlier stop-before-S05 handoff is superseded. S04 physical/device/reference/license acceptance remains partial.

## S05 — Structured Word and staged teaching

**Objective/functionality:** F15–F18 and advanced F09: DOCX/OMML/MathType pipeline, legacy graphics, Word clipboard/terminal, editable source, reveal sequence and inserted text flow.

**Actual modules:** `src/modules/documents/{model,sources,package,omml,docx,import,import.worker,clipboard,terminal-model,layout,teaching}.ts`, `WordBlockShape.tsx`, `render.tsx`; `src/app/documents/{WordTerminal,WordPreview,BlockEditor,TeachingControls}.tsx`; additive workspace schema/archive/session integration. Original sources, semantic draft and compiled page metadata remain separate explicit revisions.

**Actual interfaces:** `parseDocx(bytes, name, progress)` and cancellable worker `inspectDocx(file, signal, progress)` return `{document, sources}`; `normalizeClipboard(input, signal)` returns the same validated `DocumentModel`. `LessonSession.saveWordDraft()` persists an explicit source revision; `compileDocument(editor, model, sources, options, signal)` measures first, then performs one native semantic/layout/anchor transaction. Native `word-block` references resolve compiled page metadata; annotations use block-relative root offsets. `getWordTeaching(editor)` owns transient reveal state. S04 exports all compiled content regardless of transient cursor. Quiz parsing is implemented separately in S11 with mandatory review.

- [x] Add project-owned small/medium/large DOCX and clipboard corpus with independent literal math/count/order expectations; retain genuine authorized upstream Equation.3/OLE fixtures and provenance. Microsoft Word-rendered comparison remains unavailable.
- [x] Implement bounded OOXML/OMML and supported numbering, editable-source validation, safe PNG/JPEG/VML fallback and localized legacy/unsupported diagnostics; retain exact source. No broad MTEF/EMF/WMF converter is claimed.
- [x] Implement shared Word clipboard normalization, semantic block/equation/table edits, draft save and reviewed compilation/recompilation with non-destructive failure/cancellation.
- [x] Implement next/previous/all/section/edit/resume, root anchors, explanation extent reservation, orphan retention and native atomic undo/reflow; retain sources/draft/compiled metadata in Lesson v5/IDB3/archive3.
- [x] Run final production small/medium/large import/compile and ten-cycle measurements after the async-editor lifecycle fix. Large input checks in 891–1,183 ms and compiles in 936–2,228 ms; retained heap grows 10.934%, leaving N05 failed/open. Preserve initial 4 November evidence separately.
- [x] Confirm 105 unit tests and 142 full-suite browser passes (zero skipped/flaky cases), build/typecheck, independent outputs and fresh source review. Historical artifacts were restored; 15 changed regression artifacts are retained under S05. [Final evidence](verification/s05/results.md), [review](verification/s05/review.md). No Git repository exists, so no commit is invented.
- [x] Record the final production benchmark and its actual failed N05 threshold, with initial raw/summary/log/trace preserved under `docs/verification/s05/initial-performance/`. [Final measurements](verification/s05/performance.md).
- [ ] **Required parity/release gates:** validated editable MathType/MTEF and supported legacy graphics, Word-reviewed fidelity, physical IME/pen/Safari, authenticated U07/U08, N01/N05 and production licensing.

**Actual tests/corpus:** `tests/unit/s05-*.test.ts`, `tests/e2e/s05-{documents,import-clipboard,terminal,layout,storage,render,export-accessibility,export-assets,async-edit}.spec.ts`, `tests/performance/word.spec.ts`, `playwright.s05-performance.config.ts`, `experiments/s05/`. Existing S01–S04 regressions remain in the full run. [Results](verification/s05/results.md), [compatibility](verification/s05/compatibility.md), [performance](verification/s05/performance.md), [review](verification/s05/review.md).

The supported S05 implementation passed its declared desktop verification. Full S05 acceptance remains blocked by editable legacy math and the stated release gates. PowerPoint and mathematical domain correctness are separate milestones.

## S05A — Browser PowerPoint teaching

**Status:** bounded F42 implementation in the current workspace. See the [supported subset and decision](decisions/s05a-powerpoint.md) and [test evidence](verification/s05a/results.md).

- [x] Compare browser-native candidates locally and choose the guarded PPTX scene adapter.
- [x] Add worker-backed import, diagnostics, immutable slide backgrounds, stable annotation pages, source-derived build playback and presentation controls.
- [x] Extend local storage and lesson archives for slide scenes and original/derived sources, and compose slides with annotations in the existing PNG/PDF exporter.
- [ ] Resolve U18 with authorized access to the reference editor and compare the supported subset against a broader Office visual and timing corpus.
- [ ] Close device, typography, remaining source effects/media and capacity gates before declaring F42 parity.

The executable parser/player and UI are under `src/modules/pptx/` and `src/app/pptx/`. Verification source and fixtures are local in `tests/s05a/`. All 42 feature contracts remain in scope. S06 stays a separate milestone.

## S06 — Mathematics tools

F19–F21 are implemented for the supported subset in [ADR](decisions/s06-mathematics.md). Local verification passed for imported-archive mathematical integrity, native ownership/history, PNG/PDF, browser regressions and measured production performance. Actual HTTPS publication passed: 5 math, 3 boundary and 10 public browser cases. The parser/evaluator, adaptive interval-aware sampler, exact rational/algebraic variation analysis and calculator share a bounded worker. Versioned native math figures retain source and render data. The calculator uses visible RAD/DEG and approximate binary64 results.

- [x] Declare grammar, families and independently derived expected A–F cases.
- [x] Implement bounded expressions, numerical plotting and restricted exact analysis.
- [x] Integrate previews, graph controls/crop, native source edits and clean table PNG.
- [x] Validate mathematical source and retained outputs on untrusted import.
- [x] Finish browser/regression/performance review.
- [x] Verify source-only commit, push and actual HTTPS publication.

The subsequent explicit S07 request authorizes its current implementation and restricted release. S06 outcomes and its remaining device/reference gates are retained. Full reference grammar and U09 remain unverified.

## S07 — Isolated interactive lessons

**Current outcome** Native materials and manual POE are implemented. Passive HTML resources, declarative range state, GGB source preservation, archive 5 and disclosed posters are verified locally and on production HTTPS. GeoGebra runtime/state and arbitrary scripted simulations remain blocked. [Decision](decisions/s07-interactives.md), [evidence](verification/s07/results.md).

- [x] Preserve immutable original source bytes with native page/surface history and archive roundtrip.
- [x] Validate passive HTML package resources with hostile browser fixtures.
- [x] Implement manual POE locking, observation, explanation and fresh epochs.
- [ ] Complete isolated GGB execution, point/slider restoration and snapshots.
- [ ] Resolve a supported scripted HTML runtime and higher package targets.
- [ ] Close physical device, sustained memory and app offline reload gates.

The following original checklist retains the full feature contract.

**Objective/functionality:** F22/F23 and manual F24: approved GeoGebra/GGB, HTML plus companion assets, interaction/fullscreen/state, manual predict-observe-explain.

**Create:** `src/modules/interactive/{bundle,host,state,prediction}.ts`, `src/app/interactive/{InsertInteractive,InteractiveFrame,PredictionPanel}.tsx`, isolated host deployment/configuration only if required by approved runtime.

**Interfaces:** consumes asset/archive/object contracts; produces `InteractiveDescriptor`, allowed message schema/state/snapshot and prediction data. Host has no access to main app cookies/storage.

- [ ] Resolve licenses and define capability/CSP/resource policies before bundling vendor assets.
- [ ] Add failing isolation, path traversal, missing CSS/font/video, dynamic resource diagnostic and offline-restore tests.
- [ ] Implement bounded resource graph and separate-origin/opaque sandbox host with explicit edit/interact focus.
- [ ] Implement state/snapshot only through supported interfaces; preserve source where unavailable.
- [ ] Implement manual prediction → observe → explain/reset and percentages; verify saved lesson roundtrip and commit.

**Tests:** `tests/e2e/{interactive-isolation,interactive-restore,prediction-manual}.spec.ts`, hostile resource corpus; attempting parent storage, navigation or uncontrolled network cannot succeed.

**Done:** licensed runtime and offline declared-assets fixture work; limitations and remote dependency choices are shown before insertion; unsandboxed HTML is never accepted as parity.

## S08 — Authoring milestone readiness

**Objective/functionality:** complete F26/F28/F29 and harden the authoring integration stage, including required S05A slide scope, across cache updates, storage failures and supported devices.

**Create:** `src/app/{Settings,Help,Recovery}.tsx`, `src/service-worker.ts`, `public/manifest.webmanifest`, `src/modules/workspace/{migrations,recovery}.ts`, `tests/e2e/authoring-stage.spec.ts`.

**Interfaces:** consumes stable schema/archive/import contracts; produces versioned update protocol: finish/flush durable saves before activating compatible code, with rollback/recovery path. No hosted entitlement dependency.

- [ ] Add failing offline reload, multi-tab takeover, quota denial and interrupted schema-update tests.
- [ ] Implement explicit update availability/flush/reload and copy-on-write migrations.
- [ ] Complete scoped preferences/help, archive compatibility errors and recovery/export UX.
- [ ] Run the full authoring corpus, keyboard/screen-reader/physical-device review, production screenshots and performance checks.
- [ ] Resolve authoring U items against authenticated evidence; retain any unresolved requirement as a blocking gap and record an integration milestone. This does not approve a personal-only release.

**Tests:** `tests/e2e/{offline-update,storage-recovery,authoring-stage}.spec.ts`, migrations v1 fixtures and N01–N05/N07/N08 measurements.

**Done:** no required personal feature gap disguised as complete. Cached local teaching works offline; original portable files restore on another supported device. Full product parity is still not claimed.

## S09 — Hosted identity and room foundation

**Status.** The S09 foundation runs on Vercel, Render and Neon. The hosted rollout and follow-up checks are recorded in [S09 deployment](hosting-deployment.md). Classroom privacy, operational restore and physical device acceptance remain explicit pilot gates.

**Implemented paths:** `server/{app,config,database,index,migrations,site,maintenance}.ts`, `server/auth/`, `server/rooms/`, `server/migrations/{001-auth,002-rooms,003-room-join-guard}.sql`, `src/modules/classroom/`, `src/site/classroom/` and gated router/workspace entry. Owner-run migration and maintenance have separate CLI entry points.

- [x] Inspect current public reference sign-in page. Preserve authenticated entitlement details and F41 simultaneous board editing as unknown. No speculative CRDT.
- [x] Verify signed controlled OIDC, HttpOnly server sessions, CSRF, logout/revocation, account switching and server-authoritative entitlement. Actual Google Cloud login requires production credentials and redirect registration.
- [x] Keep local lessons independent. Verify the same ink/archive survives logout, account switching and unavailable classroom API. No adoption, cloud upload or account lesson namespace is introduced.
- [x] Implement durable room creation/lifecycle, QR after commit, scoped participant cookies, stable roster/groups, invitation expiry/rotation/revocation and idempotent retries.
- [x] Test real PostgreSQL runtime role, forced room RLS, cross-room reads/writes/FKs, failed transactions and transaction-local pool context. Add the invitation update trigger after a direct-role regression exposed write breadth.
- [x] Verify SSE replay, reset, duplicate suppression, session loss, independent browser contexts, browser reload and a forced actual Node process restart.
- [x] Measure 20 rooms ×60 participants with 100 ms scheduled RTT simulation. First run failed p95 3,499.7 ms. Five-round-trip polling achieved p95 1,108.6 ms at unchanged pool and timing budgets. Hosted capacity is unmeasured.
- [x] Document architecture, dependencies, retention tooling, deployment configuration and remaining privacy/hosting gates.
- [x] Configure the real Google project, HTTPS Render host and Neon region; verify real production login, scoped cookies and hosted room authorization/SSE behavior.
- [ ] Verify operational backup restore, remaining provider/proxy limits, physical QR scans and representative hosted load before full production acceptance.

**Interfaces:** REST returns committed room/command receipts. SSE contains durable room revisions only. Teacher and participant projections differ. Future S10 endpoints must reuse authentication, transaction-local scope and composite room identities.

**Acceptance:** local source can support S10 engineering after review. A real classroom pilot remains gated. F41 and all inherited authoring/device/format acceptance gaps remain open. The local verification corpus is ignored under the owner's source-only Git policy.

## S10 — Classroom submission to teaching board

**Objective/functionality:** F31–F34/F40: multiple products, help/feedback, compare/gallery, annotated board snapshots, differentiated task/timer/lock, teacher phone and caller.

**Source.** `server/rooms/participation*.ts`, `server/media/`, additive S10 migrations, `src/site/classroom/`, `src/app/classroom/` and `src/modules/classroom/`.

**Protocol.** Existing room SSE carries revision invalidations. Authorized participation endpoints return the committed receipt and current role-specific projection. Upload initiation, upload bytes and media finalization produce a verified asset. Accepting a product or phone capture separately attaches that asset. The board records insertion receipts in the same IndexedDB transaction as the lesson save. The caller keeps its own local roster and cycle.

- [x] Implement scoped image validation and finalization, task projections, timers, submission locks and durable help and feedback.
- [x] Verify room and participant isolation, replay, concurrent lock/acceptance, media access and capture-token rotation on disposable PostgreSQL.
- [x] Verify the S10 browser submission, gallery, annotation and phone capture journeys locally and review desktop and mobile screenshots.
- [x] Apply production Neon migrations 004–006 and verify checksum history, forced RLS and preserved S09 row counts.
- [x] Deploy the S10 backend and frontend with private R2 storage. Verify image upload and capture through Vercel and Render with bounded synthetic API fixtures.
- [x] Verify hosted gallery, Compare, annotation, durable snapshots and capture insertion using the scoped synthetic fixtures; archive their rooms and revoke their sessions after verification.
- [x] Complete a separate real Google login and verify the updated writable board with the user's saved lesson in the actual browser profile.
- [ ] Complete physical QR/camera and continuous teacher-to-phone device acceptance, retention and operational restore checks.
- [ ] Confirm representative hosted capacity with 20 rooms and 60 learners per room before a classroom pilot.

**Acceptance.** S10 is deployed on the canonical production origin. Hosted API checks, scoped-session browser journeys and a separate real Google login passed. Full production acceptance remains pending physical QR/camera and the recorded device and operating checks. A single continuous Google-to-phone submission journey is not claimed. [S10 verification](verification/s10/results.md) · [Media decision](decisions/s10-private-classroom-media.md)

## S11 — Quiz and phone predictions

**Current state:** LIVE and HOSTED FUNCTIONALLY TESTED on the canonical domain. S11 API/browser and S10 regressions passed; both synthetic rooms were archived. Broad acceptance remains open for N06 capacity, real Google sign-in and physical QR/camera. See [hosted S11 evidence](verification/s11/online/results.md) and [local load results](verification/s11/results.md).

**Objective/functionality:** F35/F36 and phone F24: review imported questions, conduct validated quiz lifecycle, receipts/scoring/teacher reports, QR prediction tally separate from quiz.

**Implemented files:** `server/quiz/{model,commands,store,routes}.ts`, `src/modules/quiz/{types,model,scoring,import,docx-import}.ts`, `src/app/classroom/{QuizEditor,QuizContent}.tsx`, `src/site/classroom/{TeacherQuiz,StudentActivities,TeacherPrediction}.tsx`, shared classroom activity types and migrations 007–008. Scoring is imported only by the server.

**Interfaces:** consumes DocumentModel and room state; produces versioned QuizDefinition/public projection, private answer key and AnswerReceipt. Question/epoch identity prevents stale answers crossing activity resets.

- [x] Record a coherent Noteboard pacing/results/revision policy; U14 reference parity remains unverified. No leaderboard.
- [x] Add failing question-type/shared-stem/private attachment and locale-number corpus tests, then verify fixes.
- [x] Implement and locally verify review, private/public projections, server deadlines, idempotent answers and audited essay grading.
- [x] Implement and locally verify independent prediction replacement, lock, reveal, reset and labeled manual counts.
- [x] Verify independent contexts, monotonic clock display, duplicate reconnect and actual Node process restart.
- [x] Roll out compatible Render/Vercel builds and ordered Neon migrations; verify hosted S11 and S10 regression with synthetic classrooms and revoke their sessions.
- [ ] Close the 20×60 capacity miss and verify real-account and physical-device flows before broad classroom acceptance.

**Actual tests:** `tests/unit/s11-quiz-{import,model}.test.ts`, `tests/unit/s11-clock.test.ts`, `tests/s11/{backend,retention}.test.ts`, `tests/s11/live-quiz.spec.ts` and the non-superuser migration-owner lane. Hidden keys are absent from student responses/streams, `0,12` equals `0.12` where configured, and reset clears old selections. Local evidence remains ignored under the source-only commit policy.

**Done:** inspected lifecycle and acceptance rules pass; objective scoring deterministic, essays ungraded until teacher action; phone predictions not mislabeled Live Quiz.

## S12 — AI and teacher-reviewed assessment

Local implementation verified; production acceptance remains gated. S12 remains undeployed during S13.

Implemented F37/F38 in server/ai and src/site/classroom/s12: real server-only Gemini transport restricted to loopback synthetic evaluation, durable capped jobs, teacher-approved immutable references, KNOW/UNDERSTAND/APPLY tutoring, confirmed image transcription and explicit review/release. Provider-off manual operation is verified.

Implemented F39–F42 in server/assessment, server/rooms/data-controls.ts and migrations 009–011: immutable rubrics, deterministic decimal marks/audit, own released results, scoped moderated peer review, maintained typed XLSX export, citations, display privacy, six-hour inactivity expiry and retryable media-first deletion.

Verification: 259 unit checks, 45 S09–S11 PostgreSQL regression checks, 11 combined S12 PostgreSQL/HTTP checks; each browser mode passed 3 with 1 expected skip. Full flagged build and typechecks passed. See [evidence](verification/s12/results.md).

Open acceptance gates: at least 100 cases reviewed by two qualified reviewers with adjudication, approved real-provider key/budget and synthetic evaluation, provider/minors data policy, hosted migrations/deployment/maintenance, physical devices and inherited S11 capacity target. The 120 generated candidates have zero human reviews or live-model runs. U15 implementation custody is resolved; external-data policy remains open. No claim of educational accuracy or production readiness.

## S13 — Operational reliability and parity release

The integrated suite passed seven cases. N06 failed at 20 rooms of 60. Promotion remains blocked.

**Objective/functionality:** prove the integrated product meets the final scope, recovery and authorization contract; close required U items and update all F statuses with evidence.

**Create/update:** `tests/e2e/parity-release.spec.ts`, `tests/performance/classroom.ts`, `docs/release/{runbook,parity-evidence,known-limits}.md`; deployment/backup/cleanup configuration only for services now used.

**Interfaces:** consumes all F criteria and actual deployment roles; produces reproducible acceptance evidence, restore/runbook results and a versioned reference comparison.

- [ ] Freeze reference and product versions and enumerate every required F criterion, deviation and unsupported case.
- [ ] Run integrated document/device/offline/classroom/AI suites and 20-room load target, with traces/screenshots/receipts attached.
- [ ] Exercise database/object backup restore, data deletion/expiry and worker/API restart; measure cleanup and recovery.
- [ ] Review code/dependency/security/accessibility findings and reverify corrections without broadening scope unnecessarily.
- [ ] Publish truthful known limits and record release decision only after required criteria pass; commit release candidate.

**Tests:** all applicable N01–N08, feature/test map and real service roles; no reliance on reference publisher's test counts or isolated screenshots.

**Done:** every required criterion across the current 42 contracts is implemented and verified, with no required unknown masquerading as parity. Authoring/hosted integration milestones do not independently establish full reference parity; no personal-only release has been approved.
