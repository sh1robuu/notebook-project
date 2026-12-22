# Feature parity matrix and acceptance inventory

S13 release hardening is in progress on `codex/s13-release-hardening`. Production remains S11 `03aed7f` with Neon 008. S12 remains local with external AI disabled. See [S13 evidence](release/parity-evidence.md) for all 42 decisions. Earlier milestone descriptions and plans below are historical.

S08 adds per-lesson writer fencing and recovery to F25, checked import-as-new to F26, scoped offline caching and updates to F28, and local settings, help and shortcut discovery to F29. Reference V/D/I/U labels remain unchanged. [S08 implementation and remaining gates](personal-release-audit.md)

S07 has a verified restricted release on 9 November 2026, committed as 57c6348 and deployed to the production alias with 21 passing HTTPS acceptance cases. It adds native source-backed local materials, passive HTML companions, a declared numeric control, static export fallbacks and manual Predict–Observe–Explain rounds. Full S07 acceptance remains open because isolated GeoGebra execution/state and authored HTML JavaScript/modules are blocked. Verification and release outcomes are recorded in [S07 results](verification/s07/results.md), with the contract in [S07 decision](decisions/s07-interactives.md). All 42 feature contracts remain in scope.

S06 is complete for its declared mathematical subset on 9 November 2026: implementation, verification, source-only commit b2f5648, main push, Vercel deployment and actual HTTPS tests passed. Function graphs, restricted exact variation tables and the scientific calculator are integrated with native source-backed math objects. [S06 decision](decisions/s06-mathematics.md) defines the grammar, supported proofs and limits. [S06 verification](verification/s06/results.md) records current test, performance and deployment outcomes.  All 42 tracked features remain in scope. Physical-device, Word/MathType fidelity, authenticated reference and inherited N01/N05 acceptance gates retain their recorded status.

Current scope includes all 42 feature contracts. The owner uses the deployed app personally. Whiteboard-first describes the implementation order. S05 and S05A provide documented subsets, and S06 adds F19–F21. Older milestone counts and gates below remain historical evidence. S10 included classroom workflows and the S09.5 interface, with acceptance gaps recorded in [S10 verification](verification/s10/results.md).

## Historical implementation authority (S05)

F09/F15–F18 now have integrated supported S05 implementations, and F26 includes original Word sources, source drafts, compiled semantic content and anchors in Lesson v5/archive3. These are partial implementation/acceptance entries, not reference-parity completion. Modern OMML, genuine Equation.3 source detection, visual fallback and editable MTEF are distinct. The final full-browser suite passes all 142 tests; N05 retained heap fails its ten-cycle threshold. Reference V/D/I/U labels and U07/U08 remain unchanged. [S05 results](verification/s05/results.md), [compatibility](verification/s05/compatibility.md), [performance](verification/s05/performance.md), [review](verification/s05/review.md), [decision](decisions/s05-word-teaching.md).

## Historical S04 implementation authority

F14/F27 now have functional supported root implementations in S04, alongside S01–S03. Their V/D/U reference labels remain unchanged: local synthetic implementation tests do not establish observed reference equivalence. PDF source formats, native raster fallbacks and unresolved acceptance are explicit in the [S04 decision](decisions/s04-pdf-teaching-export.md) and [verification](verification/s04/results.md). No row is declared full production/reference acceptance by this ledger.

Historical S01/S02 evidence establishes the F02–F10/F25/basic F26/F29 subsets; S03–S05 additions are recorded in the current ledger. **None is declared fully accepted or reference-parity complete.** Other unlisted rows remain required future work. Isolated S00 probes do not complete feature contracts. V/D/I/U describe reference evidence, not project completion. Source E IDs resolve in the [audit register](reference-audit.md#source-register). Known reference gaps remain explicit.

Test families: G geometry/model; P pointer/device; H history; L persistence/archive; B browser journeys; C document corpus; M mathematical correctness; A accessibility; S authorization/isolation; R real-time/recovery; Q quiz; E provider evaluation. Details: [testing strategy](testing-strategy.md). S00 evaluates feasibility; the owner below is the slice responsible for the complete feature.

## Coverage map

### Historical implementation ledger

| Contract               | Implemented through S05 (declared desktop subset verified)                                                                                                                                                                                                                             | Remaining acceptance/behavior                                                                                                                                                                       |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F02                    | Native pen/highlighter, six colors/four widths, taps, browser-supplied pressure, vector snapshots/reload                                                                                                                                                                               | Physical quality/pressure, N01 performance, optional opacity/smoothing/prediction controls and exact reference settings unverified/unimplemented                                                    |
| F03                    | Finger-pan/write modes, two-touch transition, pen/palm policy, cancel/stale-pointer recovery; synthetic Chrome/CDP tests                                                                                                                                                               | Physical Windows/iPad palm/hover, pen-only sensitivity controls, Safari/other browser matrix unverified                                                                                             |
| F04                    | Native whole erase and custom transformed connected-centerline partial erase, unique stacking indices, one native undo gesture                                                                                                                                                         | Right-drag quick erase and hardware return rules unimplemented; physical zoom/edge feel and exact U02 reference geometry unverified                                                                 |
| F05                    | Native session undo/redo, new branch clears redo, exact partial-erase restoration                                                                                                                                                                                                      | No cross-reload undo history; S03 adds separate scratchpad and native page transactions; no cross-reload history                                                                                    |
| F10                    | Native pan, zoom .25–4, Fit/reset, coordinate invariance and numeric roundtrip tests; S03 persists independent per-page/scratch cameras and provides deliberate Fit                                                                                                                    | Physical pinch anchors/high-DPI/calibrated N02 and ten-thousand-stroke frame budget unpassed; S03 persists per-page and scratchpad camera preferences                                               |
| F25                    | Transaction-acknowledged autosave, serial save states/retry, checkpoint recovery, writer fencing, reload and real renderer-crash test                                                                                                                                                  | Actual disk quota/eviction/power loss, future migrations, 50 MB N03 and memory acceptance remain open; S03 records ten-cycle observations; full snapshots/retained old lesson rows are known costs  |
| F26 basic              | Checked archive3, transactional restore/Previous lesson, Lesson v5 main/independent scratch, native objects/equations/images, original PDF/Word sources, semantic draft/compiled blocks; legacy lesson/archive migration                                                               | S05 adds semantic Word/source/drafts in Lesson v5/archive3; NBINK, disk-source collection/PWA and complete F26 remain S08                                                                           |
| F06                    | Native click/rectangle/Shift/freeform crossing brush, multi-transform, numeric fields, group/ungroup, duplicate/delete/history/persistence                                                                                                                                             | Physical touch and full N02/reference hit/lasso equivalence unverified; native brush is not enclosed lasso                                                                                          |
| F07                    | Native line/arrow/rectangle/ellipse/triangle/pentagon/hexagon; style/fill/opacity, arrow endpoint binding, alignment, explicit straight-ink correction with exact undo                                                                                                                 | Complete subject instruments/U03, rounded rectangle/reference triggers and line endpoint snap acceptance remain open                                                                                |
| F08                    | Native rich multiline text, fonts/size/B/I/U/color/alignment/background, actual-caret paste; KaTeX editable source and invalid-source recovery; tested save/restore/history                                                                                                            | Physical Telex/VNI and iPad composition unverified; no universal LaTeX/Word/OMML/MTEF claim                                                                                                         |
| F09                    | Local PNG/JPEG picker/drop/paste, independent mixed objects, safe HTML and shared structured Word clipboard normalization, retained original flavors, source-asset archive/reload, permissions and async-race handling                                                                 | Browser/OS Word clipboard formats and physical IME remain unverified; RTF is source-preserved with HTML/plain fallback, not a broad parser. No remote images, SVG/GIF/WebP or uploads               |
| F29 basic              | Central Ctrl/Cmd shortcut registry, focus/composition guards, relevant board/selection/image/multi menus; native text menu retained                                                                                                                                                    | Full reference help/settings/menu inventory and macOS/Safari/assistive-tech tests remain open; S08 owns completion                                                                                  |
| F11                    | Native pages/order/history, real lazy previews, finite paper and armed one-shot extension                                                                                                                                                                                              | Exact reference extension, physical usability and performance acceptance remain open                                                                                                                |
| F12                    | Independent lesson-level scratchpad store/history/camera/tools, right/bottom/single-region layout, clear/reset and archive persistence                                                                                                                                                 | U04 reference association, physical device and assistive-tech acceptance remain open                                                                                                                |
| F13                    | Transient bounded laser/fade, reduced-motion dot, manual hidden flags and presentation/fullscreen recovery                                                                                                                                                                             | U05 reference lifetime/shortcuts and physical/browser matrix remain open                                                                                                                            |
| F14                    | PDF.js worker, staged picker/drop import, password retry/unlock, immutable source/page mapping, lazy bounded rendering, reading-mode source text, native editable annotations, source persistence/archive restore                                                                      | U07 exact reference formats/behavior, forms/XFA and unsupported annotation appearances require flattening, scans have no OCR; physical pen/touch/Safari and aggregate memory acceptance remain open |
| F27                    | Opaque PNG current page/selection/numeric region/explicit scratchpad, layer/resolution options; PDF current/range/all and explicit scratchpad, original-page vector/text embedding plus disclosed native raster fallbacks, actual generated-file reopen                                | U11 reference PDF export behavior, full native text/vector-font/annotation fidelity, tagged accessibility, hostile corpus and device acceptance remain open; inspect exact evidence/limits          |
| F15                    | Bounded local worker OOXML, typed paragraphs/lists/merged+nested tables/PNG+JPEG/images/sections/styles, immutable DOCX, staged review/cancel and distinct isolated source/semantic previews                                                                                           | Desktop corpus verified; missing Word-rendered pagination oracle, unsupported floating/crop/rotation layout diagnosed; physical fonts/Safari and U07 remain open                                    |
| F16                    | Independently specified modern OMML fractions/roots/scripts/sums/integrals/limits/matrices/systems/piecewise, grouped script bases and editable KaTeX source; original fragments; genuine Equation.3/OLE retention; safe raster/VML preview where present                              | Editable MathType/MTEF, modern MathType authorship/coverage and general EMF/WMF conversion remain blocked; unsupported/incomplete equations and numbering remain explicit diagnostics               |
| F17                    | Shared Word HTML/plain normalization, retained RTF/source flavors, semantic text/table/equation edits with preview/revert, durable draft, reviewed compile/recompile and diagnostic navigation; failed compilation retains prior teaching work                                         | RTF is retained rather than broadly parsed; real OS Word paste/physical IME and Safari remain unverified; desktop corpus verified; no native DOCX writer                                            |
| F18                    | Native semantic block refs, fixed world-column reflow/root anchors, explanation-space reservation, reviewed orphan retention, atomic undo; transient next/previous/all/section/edit/resume; reopen editing shows all blocks, Start teaching prepares zero; exports all compiled blocks | Exact U08 remains unknown; physical pen/touch/IME and Word pagination are unverified; ten-cycle N05 retention threshold fails, inherited N01 stays open                                             |
| F42 | Local PPTX import, source-aware visibility builds, stable editable annotation pages, archive restore and static annotated export. | Partial. U18, full Office rendering and animation parity and device acceptance remain open. |
| All other unlisted IDs | No root implementation; all 42 contracts preserved below | Continue the remaining roadmap slices. |

Evidence and exact limitations: [S05 results](verification/s05/results.md), [Word compatibility](verification/s05/compatibility.md), [measured performance](verification/s05/performance.md), [S02 verification](verification/s02/results.md), [S01 verification](verification/s01/results.md), [architecture deviations](decisions/s01-foundation.md), [physical checklist](verification/s01/device-checklist.md).

S00 evidence supports parts of F02–F06/F10 (engine behavior), F14/F27 (PDF seam), F15/F16 (modern OMML only), F19/F21 (narrow math evaluation), F23 (synthetic isolated HTML), F25/F26/F28 (storage/cache seams). No row changes to complete: partial erasing, physical pen/touch, full documents/math and all hosted workflows still need their owning slices. [Evidence, unsupported inputs and readiness](decisions/s00-results.md).

| ID  | Feature and purpose                   | Reference status / evidence                               | Owner                            | Tests     |
| --- | ------------------------------------- | --------------------------------------------------------- | -------------------------------- | --------- |
| F01 | Account, sign-in, entitlement         | V entry only; D E01/E10/E14/E31/E44; conflicts unresolved | S09                              | B/S/L     |
| F02 | Pen/highlighter and stroke quality    | D E03/E04/E30                                             | S01                              | G/P/B     |
| F03 | Pen/touch arbitration                 | D E03/E25                                                 | S01                              | P/G/A     |
| F04 | Erasers and quick erase               | D E04/E27/E43; geometry U                                 | S01                              | G/H/P     |
| F05 | Undo/redo                             | D E03/E04/E28                                             | S01                              | H/L       |
| F06 | Selection and object manipulation     | D E03/E27                                                 | S02                              | G/H/B/A   |
| F07 | Shapes and teaching instruments       | D E04/E24/E30; full library U                             | S02                              | G/P/H     |
| F08 | Text and equation objects             | D E26/E28/E41                                             | S02                              | B/C/H/A   |
| F09 | Images and clipboard                  | D E28/E29; browser-specific formats U                     | S02, extended S05                | C/B/L     |
| F10 | Pan/zoom/navigation                   | D E03/E25/E30                                             | S01                              | G/P/B     |
| F11 | Pages and paper                       | D E03/E04/E15; full page operations U                     | S03                              | G/H/L/B   |
| F12 | Independent scratchpad                | D E24/E39/E40/E41                                         | S03                              | G/P/H/L/A |
| F13 | Laser and presentation chrome         | D E15; laser details U                                    | S03                              | B/P/L     |
| F14 | PDF rendering and annotation          | D E05                                                     | S04                              | C/G/B/L   |
| F15 | DOCX import and normalization         | D E05/E29                                                 | S05                              | C/L/B     |
| F16 | OMML/MathType/legacy graphics         | D E05/E29/E37/E38                                         | S05                              | C/M/S     |
| F17 | Word terminal                         | D E29; exact current UI U                                 | S05                              | C/B/L     |
| F18 | Staged teaching and block editing     | D E26/E42/E43                                             | S05                              | B/G/H/C   |
| F19 | Function graphing                     | D E06                                                     | S06                              | M/G/B     |
| F20 | Variation tables                      | D E06                                                     | S06                              | M/C/B     |
| F21 | Scientific calculator                 | D E12; operations U                                       | S06                              | M/B/A     |
| F22 | GeoGebra and GGB                      | D E07                                                     | S07                              | B/L/S     |
| F23 | HTML/material simulations             | D E08/E15                                                 | S07                              | S/C/B/L   |
| F24 | Predict-observe-explain               | D E22/E23; distinct from quiz                             | S07 manual, S11 phone            | M/R/B/S   |
| F25 | Drafts, autosave, recovery            | D E09/E14                                                 | S01                              | L/B       |
| F26 | Portable lessons and restore          | D E09/E15; NBINK format U                                 | S01 basic, S08 complete          | L/C/S     |
| F27 | PNG/PDF export                        | D PNG E06/E41; general PDF export U                       | S04                              | C/G/B     |
| F28 | PWA/offline/update                    | V install disclosure; D E11/E14/E15                       | S08                              | B/L/S     |
| F29 | Settings/help/shortcuts/menus         | D E03/E25/E27/E29/E43; full list U                        | S02 basic, S08 complete          | B/A/P     |
| F30 | GroupHub rooms/rosters/QR             | D E18/E23/E32–E35                                         | S09                              | S/R/B     |
| F31 | Products, help, feedback              | D E18/E34/E41                                             | S10                              | R/S/B/C   |
| F32 | Display/compare/gallery/snapshot      | D E18/E41                                                 | S10                              | B/R/G/A   |
| F33 | Task differentiation/timer/locks      | D E18/E19/E41                                             | S10                              | R/S/B     |
| F34 | Teacher phone capture                 | D E23                                                     | S10                              | R/S/C/B   |
| F35 | Live Quiz import/question bank        | D E36/E37/E38                                             | S11                              | Q/C/S     |
| F36 | Live Quiz conduct/results             | D existence E36; lifecycle/results U                      | S11                              | Q/R/S/A   |
| F37 | AI provider credentials/orchestration | D E16/E21; deployed web path U                            | S12                              | S/E/R     |
| F38 | AI tutoring and assessment            | D E16–E21                                                 | S12                              | E/S/B/C   |
| F39 | Rubrics, peer review, privacy         | D E17                                                     | S12                              | S/R/B/C   |
| F40 | Random learner caller                 | D E23                                                     | S10                              | G/B/A/L   |
| F41 | Simultaneous board coauthoring        | U; real-time submissions do not establish it              | S09 investigate; S13 disposition | R/S/H     |
| F42 | Browser PowerPoint/slide presentation | D E41/E45; live web support/subset U                      | S05A                             | C/B/G/L   |

F42 is additional scope discovered in the official browser-slide release notes; its current supported subset must be inspected before a parity commitment.

## Personal workspace contracts

### F01 — Account and entitlement

S09 authentication and explicit operator-granted entitlement run on the production classroom API. Hosted verification confirms the Google authorization redirect, PKCE and callback cancellation. A separate fresh real Google account sign-in returned the known entitled teacher to production classroom controls during the S10 deployment run. The same browser opened the updated writable board with its saved lesson. Local lessons stay device-owned and recovery/export remain available. Physical QR/camera and a continuous teacher-to-phone journey remain separate acceptance checks. [Auth contract](authentication.md) · [Current evidence](verification/s10/results.md)

- **Purpose/interaction:** sign in with Google, inspect account/expiry, sign out and manage permitted sessions. S01 uses a local development owner to isolate ink work; full account/entitlement remains required in S09. This sequence is not approval for a no-auth release.
- **Behavior/states:** signed out → authorizing → entitled/trial/expired; cancelled/failed/offline; logout returns safely. Never erase or hide the recovery/export route for existing work when rights expire.
- **Input/output/dependencies:** OAuth identity and validated server entitlement → scoped workspace/session; session module and local adoption migration. Device-cap and activation-code contracts remain U.
- **Edges:** denied consent, stale callback, clock changes, repeated trial start, account switching, lost connectivity.
- **Acceptance/test:** cancellation preserves lesson; logout invalidates server session; user B cannot open A's hosted resources. Local lessons retain their existing device namespace until an explicit adoption design is implemented; earliest trial start cannot reset. B/S/L. Evidence V entry, D E01/E10/E14/E31/E44.

### F02 — Pen and highlighter

- **Purpose/interaction:** select color, width, opacity/tool, smoothing and optional prediction; draw a tap or stroke with pen/mouse/finger as allowed.
- **Behavior/states:** ready/drawing/committing/cancelled; actual samples form vector geometry, predicted points are transient. Highlighter opacity is stable across sample density; live and committed outlines match.
- **Input/output/dependencies:** pointer samples/pressure → Stroke objects with stable page/surface ownership; engine, stroke outline library, settings.
- **Edges:** zero pressure, zero-length tap, high zoom, sharp corners, rapid lifting, pointer leaving viewport.
- **Acceptance/test:** a tap survives reload; 400% zoom remains vector-sharp; one completed stroke is one edit; measured N01 passes without React renders per sample. G/P/B. D E03/E04/E30.

### F03 — Pen, palm and touch

- **Purpose/interaction:** choose pen-only, finger-write/two-finger-pan, or finger-pan modes and sensitivity; pinch or drag on the active surface.
- **Behavior/states:** idle/pen-writing/touch-pending/panning/pinching/cancelled. Pen contact suppresses touch editing/navigation; supported hover may improve arbitration but cannot be assumed on every device.
- **Input/output/dependencies:** pointer type, buttons, contact geometry, settings → gesture intent; engine input state machine.
- **Edges:** palm after lift, missing pointerup, capture loss, browser blur, second finger, rotation, gesture beginning over controls.
- **Acceptance/test:** pen+palm never zooms or reveals a block; cancelling clears all stale pointers; deliberate pinch anchors to its center. Synthetic sequence tests plus real stylus/touch testing required. P/G/A. D E03/E25.

### F04 — Erasing

- **Purpose/interaction:** erase part of a stroke, erase an entire contacted object/stroke, or right-drag quick erase; provide visible eraser extent.
- **Behavior/states:** hover/erase/commit/undo; proposed partial erasure splits retained centerlines with pressure interpolation. Whole-object erasing never modifies PDF backgrounds. Pen lift returns from an eraser to pen as documented; exact touch/mouse return behavior awaits inspection.
- **Input/output/dependencies:** eraser path/radius and active surface → remove/replace commands; geometry/hit tests/history.
- **Edges:** zoom-scaled radius, transformed strokes, overlapping text/images, context-click versus drag, repeated hits.
- **Acceptance/test:** undo restores byte-equivalent authored data; right-click alone erases nothing; no effect on the other surface. G/H/P. D E04/E27/E43; partial erase contract proposed pending U02.

### F05 — Undo and redo

- **Purpose/interaction:** keyboard/toolbar restore or reapply authored edits.
- **Behavior/states:** empty/can-undo/can-redo; each gesture or user command is atomic. A new edit after undo clears redo. Proposed scope: active surface history for drawing/manipulation, lesson history for page structure; focus makes scope visible.
- **Input/output/dependencies:** committed command → inverse/replay patch; board command store and durable journal.
- **Edges:** cancelled gesture, asset insertion, page deletion, partial erasure, imported lesson, history memory limit.
- **Acceptance/test:** edit → undo → redo reproduces semantic snapshot, preserves referenced assets, and never undoes another surface by surprise. History need not persist across restart; that is a declared target choice awaiting reference confirmation. H/L. D E03/E28.

### F06 — Selection and manipulation

**S02 implementation:** Native selection, grouping, numeric and pointer transforms, identity/history/archive checks are implemented; freeform selection is a crossing brush. Physical and full reference acceptance remain open. [Evidence](verification/s02/results.md).

- **Purpose/interaction:** tap/lasso, multi-select, move, resize, rotate, duplicate, delete and adjust supported properties; keyboard alternatives.
- **Behavior/states:** none/selecting/selected/transforming/committed; handles are screen-sized, geometry is world-based. Escape cancels an uncommitted transform. Proposed numeric properties permit precise accessible movement.
- **Input/output/dependencies:** hit/lasso region and transformation → object patches; geometry, renderer hit regions, history.
- **Edges:** rotated/locked objects, transparent paths, tiny targets, selection across page edges, aspect-ratio constraints.
- **Acceptance/test:** hit tests remain correct after pan/zoom/DPR change; undo restores the complete selection transform; duplicate has new IDs and shared immutable asset references. G/H/B/A. D E03/E27.

### F07 — Shapes and teaching instruments

**S02 implementation:** Seven native basic shape choices, style/fill/opacity, arrow binding/alignment and explicit straight-ink correction are implemented. No subject-specific instrument is declared complete; U03 remains open. [Evidence](verification/s02/results.md).

- **Purpose/interaction:** insert line/arrow/rectangle/ellipse/triangle, use confirmed subject tools, optionally recognize a held/freehand shape and snap endpoints.
- **Behavior/states:** choosing/preview/placed/editable; recognized objects retain original surface and become one reversible edit. Complete ruler/compass and subject-library scope requires U03 inspection.
- **Input/output/dependencies:** endpoints/style/recognition setting → semantic Shape objects; geometry, selection and history.
- **Edges:** nearly degenerate geometry, false recognition, snapping at different zooms, moving scratchpad objects.
- **Acceptance/test:** correction on the scratchpad never creates a main-board object; rejecting/undoing correction recovers the stroke; shapes retain parameters after restore. G/P/H. D E04/E24/E30.

### F08 — Rich text and equations

**S02 implementation:** Native rich Unicode text and editable KaTeX source are implemented and persisted. Synthetic composition/caret/history tests pass the recorded Chrome subset; physical Telex/VNI remains unverified. [Evidence](verification/s02/results.md).

- **Purpose/interaction:** create/edit a text box at the caret, format font/size/style/alignment/color, enter equation source and return to rendered view.
- **Behavior/states:** selected/editing/composing/preview/error; IME composition is not intercepted by shortcuts. Store sanitized structured text and equation source, never executable pasted HTML.
- **Input/output/dependencies:** text/runs/LaTeX → Text or Equation objects; DOM editor, KaTeX, typography, history.
- **Edges:** Vietnamese accents, long equations, unsupported commands, font loading, paste in middle, rotated text selection.
- **Acceptance/test:** caret insertion occurs at the clicked position, Escape commits consistently, source remains editable after restore, invalid math shows source/error without losing text. B/C/H/A. D E26/E28/E41.

### F09 — Images and clipboard

**S02 implementation:** PNG/JPEG and bounded sanitized HTML/text/image clipboard paths are implemented; original source bytes remain independent assets. Browser permissions, supported-subset notices and limits are explicit. [Evidence](verification/s02/results.md).

- **Purpose/interaction:** insert local image or paste text, HTML/RTF/images from the clipboard into the board or current caret; S05 now routes supported Word material through the shared structured normalizer and terminal review. RTF is retained with explicit unsupported-conversion diagnostics; actual OS/Word clipboard availability remains unverified.
- **Behavior/states:** reading/preview/unsupported/placed; independent image objects retain aspect ratio and can transform separately from text. Ask for manual paste when clipboard read is unavailable.
- **Input/output/dependencies:** permitted clipboard formats/files → sanitized blocks and asset references; clipboard adapter, decoding worker, asset store.
- **Edges:** RTF with embedded images, file URLs, cross-origin images, oversized decode, malicious markup, mixed MIME formats.
- **Acceptance/test:** resizing pasted text cannot stretch its independent image; blocked clipboard permission has a usable fallback; roundtrip retains image bytes. C/B/L. D E28/E29.

### F10 — Navigation and coordinates

- **Purpose/interaction:** wheel/drag pan, pinch or zoom control, fit/reset, independent surface navigation.
- **Behavior/states:** idle/pan/pinch/fit; zoom anchored at the pointer/gesture center; camera changes do not change objects. Proposed zoom range 25–400%; exact reference limits U.
- **Input/output/dependencies:** screen deltas and viewport size → Camera; geometry transform and input arbitration.
- **Edges:** DPR change, side panel opening, screen rotation, stale capture, browser zoom, scroll nesting.
- **Acceptance/test:** N02 transform precision holds; tapping after a pinch hits the intended point; scratchpad camera changes leave main camera identical. G/P/B. D E03/E25/E30.

### F11 — Pages and paper

- **Purpose/interaction:** add/navigate/duplicate/reorder/delete pages, select paper; extend blank paper at the end with a deliberate swipe. Operations beyond add/extend await exact reference confirmation.
- **Behavior/states:** empty/loading/active/reordering/delete-confirmation; stable page IDs and finite page geometry. One extension per completed swipe, reversible. Imported content does not silently grow by swipe.
- **Input/output/dependencies:** page commands/paper settings → ordered page records; engine, history, thumbnails, persistence.
- **Edges:** last-page deletion, large page count, mixed imported sizes, objects crossing edges, reordered source pages.
- **Acceptance/test:** annotations follow stable page IDs after reorder; cancelling deletion preserves work; one swipe cannot append multiple pages. G/H/L/B. D E03/E04/E15; other operations target/U04.

### F12 — Scratchpad

- **Purpose/interaction:** open/close, dock right/bottom, resize split, zoom/fit independently, reposition/reset its controls.
- **Behavior/states:** hidden/open/collapsed/resizing; hidden content remains saved. Proposed lesson-level scratchpad association until U04 resolved. Controls stay inside the visible safe area above page controls.
- **Input/output/dependencies:** split/camera and surface commands → scratchpad surface/settings; two engine instances over shared lesson assets.
- **Edges:** long PDF scroll, rotation, narrow viewport, laser mode, shape correction, divider at a limit.
- **Acceptance/test:** content/settings roundtrip; no cross-surface undo or object migration; collapsed handle always reachable by keyboard/touch; zoom one surface does not move the other. G/P/H/L/A. D E24/E39/E40/E41.

### F13 — Laser and presentation chrome

- **Purpose/interaction:** transient pointing during teaching and temporarily reduce page/scratchpad chrome.
- **Behavior/states:** inactive/active/fading; preserve whether the teacher manually hid controls before laser. Laser marks are ephemeral, excluded from backup/export by default.
- **Input/output/dependencies:** pointer trail/tool switch → transient overlay and restored UI state; engine overlay, presentation state.
- **Edges:** cancel, fullscreen exit, hidden controls before activation, keyboard focus restoration.
- **Acceptance/test:** exiting laser restores controls only if laser hid them; lesson snapshot/hash does not change from pointing. B/P/L. D restoration E15; trail lifetime/shortcuts U05.

## Documents and mathematics contracts

### F14 — PDF

- **Purpose/interaction:** open PDF, navigate pages, zoom and annotate; expose source text/accessible reading where available.
- **Behavior/states:** validation/loading/password-needed/ready/cancelled/error; render visible pages at bounded resolution. Annotations are separate from the source and attached to stable page coordinates.
- **Input/output/dependencies:** PDF bytes → source asset, page descriptors, cached render tiles, annotation objects; PDF.js worker, asset store.
- **Edges:** rotated/cropped pages, scans, missing fonts, encrypted/corrupt files, 100-page documents, cancellation mid-render.
- **Acceptance/test:** ink alignment survives zoom/orientation/reopen/export; cancellation leaves the previous lesson intact; passwords are not saved. C/G/B/L. D E05; password handling target/U07.

### F15 — DOCX

**S05 implementation:** staged worker import preserves the verified semantic subset and exact originals, with separate visual/teaching projections and element diagnostics. The full browser suite passes; Microsoft Word pagination and U07 remain unverified. [Compatibility](verification/s05/compatibility.md).

- **Purpose/interaction:** open a local DOCX, inspect preview/warnings, create a structured teaching lesson.
- **Behavior/states:** validating/parsing/preview/partial-support/accepted/error; retain source bytes and semantic paragraphs/tables/images/math. Disable executable and external document content. No silent upload.
- **Input/output/dependencies:** OOXML zip → DocumentModel, assets, diagnostics; import worker/adapter and S00 converter decision.
- **Edges:** headings mistaken as options, nested tables, merged cells, missing fonts, section orientation, decompression bombs, DOC rather than DOCX.
- **Acceptance/test:** fixture block/image/equation counts reconcile with diagnostics; source order is preserved; unsupported constructs are identified before accept. A PDF fallback is a recovery path, not structured DOCX parity. C/L/B. D E05/E29.

### F16 — Word equations and legacy images

**S05 implementation:** supported modern OMML is editable and source-preserved. Genuine Equation.3/OLE fixtures are detected without being mislabeled as modern MathType success. Safe raster preview is visual-only; editable MTEF and general metafile conversion remain blocked. [Compatibility matrix](verification/s05/compatibility.md).

- **Purpose/interaction:** convert supported OMML and MathType equations to editable source and render EMF/WMF/VML pictures without distortion.
- **Behavior/states:** supported/converted/fallback/unsupported; diagnostics distinguish OMML, MTEF/OLE and image fallback. Never guess a missing equation or use generative OCR as a silent authoritative converter.
- **Input/output/dependencies:** equation records/legacy picture bytes → LaTeX/MathML or preserved fallback plus provenance; mature converter gate and sandbox.
- **Edges:** nested fractions/indices, matrices, integral limits, corrupt OLE, EMF bounds, absent fallback images.
- **Acceptance/test:** teacher-reviewed expected expressions and visual corpus pass; any missing equation is a failure. Unsupported MTEF blocks exact parity release until a lawful validated converter exists. C/M/S. D E05/E29/E37/E38.

### F17 — Word terminal

**S05 implementation:** source drafts, semantic text/table/equation editing, validation/revert, staged compilation/recompilation, diagnostics and durable reload/archive restoration are integrated. RTF-only content receives recovery guidance; real OS clipboard and physical IME remain unverified. [Evidence](verification/s05/results.md).

- **Purpose/interaction:** paste Word content, inspect/edit math source, compile into a new staged lesson, revise and compile again.
- **Behavior/states:** empty/draft/composing/compiling/diagnostics/ready; terminal draft survives close/reopen; S05 uses explicit checked-file replacement/clear/discard review and normalization into a working semantic draft. Exact reference next-paste/replacement behavior remains U07/U08.
- **Input/output/dependencies:** clipboard HTML/RTF/text → shared import DocumentModel; F09/F15/F16, draft storage.
- **Edges:** unavailable RTF, missing VML image, source delimiters removed, repeat compilation, cancelled replacement.
- **Acceptance/test:** file import and equivalent clipboard input produce equivalent supported semantic blocks; editing LaTeX changes the compiled equation; current lesson is preserved on compile failure. C/B/L. D E29.

### F18 — Teaching/reveal mode

**S05 implementation:** native semantic blocks, root-relative reflow anchors and guarded reveal controls are integrated; durable source/compiled edits are separate from transient cursor state. Reopening shows all blocks in editing mode; Start teaching prepares zero revealed blocks. Export explicitly includes all compiled content. These are target policies, not confirmed U08 behavior. N05 remains failed/open. [Evidence](verification/s05/results.md).

- **Purpose/interaction:** next/previous by button/shortcut/configured gesture, select/reformat an already revealed block, insert text below it.
- **Behavior/states:** prepared/revealed-to-N/editing/finished; inserted text participates in document flow. Persist document edits separately from transient reveal position; save policy for reveal position awaits U08.
- **Input/output/dependencies:** reveal cursor and block edit → visible structured document; DocumentModel layout and block-anchored ink.
- **Edges:** long options, delayed font/math layout, inserted multiline text, swipe versus palm, editing focus while Space pressed.
- **Acceptance/test:** future reveal appears below inserted text without overlap; annotations track their block; selection edit/delete/undo keeps reveal order. B/G/H/C. D E26/E42/E43.

### F19 — Function graphs

- **S06 implementation** Implemented for the declared real explicit-function subset, with adaptive interval-safe samples, conservative gaps, numerical viewport/crop controls and native source-backed shapes. See [S06 evidence](verification/s06/results.md).

- **Purpose/interaction:** enter expression, choose domain/window, preview, crop and insert graph.
- **Behavior/states:** parsing/evaluating/preview/invalid/unsupported; use an allowlisted expression AST, not arbitrary JS. Adaptive sampling respects discontinuities.
- **Input/output/dependencies:** expression/viewport → Graph object with reproducible source/configuration; math worker, renderer.
- **Edges:** poles, log/sqrt domain, overflow, oscillation, implicit/parametric functions not yet supported.
- **Acceptance/test:** `1/x` has no line across its pole; nonfinite samples are segmented; restored graph matches source and bounds. Unsupported expression families are named. M/G/B. D E06; full supported domain U09.

### F20 — Variation tables

- **S06 implementation** Implemented for cubic rational-coefficient polynomials, bounded quadratic rational expressions and affine ln/sqrt/abs families, with exact root/sign/limit reasoning. Outside-family cases return unsupported or inconclusive. See [S06 decision](decisions/s06-mathematics.md).

- **Purpose/interaction:** inspect domain, derivative, critical points, limits and intervals before inserting/exporting.
- **Behavior/states:** supported/analyzing/preview/unsupported; exact results only for a declared supported function class. Numerical guesses must not be labeled proof.
- **Input/output/dependencies:** function and bounds → structured table and clean PNG; symbolic/numeric analysis gate, math renderer/export.
- **Edges:** repeated roots, endpoint singularities, missing domain points, non-differentiability, infinite limits.
- **Acceptance/test:** reviewed fixtures include `x^3-3x`, `1/x`, `ln(x)` and repeated-root cases; each interval sign and domain exclusion is correct; controls are excluded from PNG. M/C/B. D E06; exact reference algorithm U09.

### F21 — Calculator

- **S06 implementation** Implemented finite arithmetic/scientific operations, visible DEG/RAD, session history and native text insertion. Approximate binary64 display uses 15 significant digits. See [S06 evidence](verification/s06/results.md).

- **Purpose/interaction:** enter scientific expressions with visible angle mode/history and insert/copy a result.
- **Behavior/states:** entry/result/error; proposed radians/degrees toggle explicit, finite precision documented. No hidden arbitrary-code execution.
- **Input/output/dependencies:** expression/mode → value/formatted result; same bounded math worker as F19.
- **Edges:** division by zero, factorial limits, locale decimals, complex result, overflow.
- **Acceptance/test:** mode changes produce correct known trigonometric values; invalid input retains editable source and error; keyboard accessible. M/B/A. D existence E12; operation list U09.

### F22 — GeoGebra

- **S07 status** Partial. Local GGB validation, metadata, exact byte retention/download and archive roundtrip work. Runtime, changed construction restoration and snapshots remain blocked by tested vendor isolation failures.

- **Purpose/interaction:** open permitted embedded graph/geometry workspace or local GGB, adjust sliders, return to board editing.
- **Behavior/states:** network-needed/loading/interactive/snapshot/unavailable; load only after explicit open. Preserve GGB source and supported state. License clearance is a release gate.
- **Input/output/dependencies:** GGB/approved material/configuration → isolated frame, saved source/state, export preview; GeoGebra-supported embedding.
- **Edges:** first load offline, invalid GGB/scripts, frame focus, unsupported snapshot, provider outage.
- **Acceptance/test:** known slider construction restores equivalently; frame cannot read app credentials; unavailable rendering preserves source. B/L/S. D E07; exact offline/state contract U10.

### F23 — HTML and interactive materials

- **S07 status** Restricted subset. HTML/ZIP/directory with local CSS/images/fonts/media, passive controls and one declared numeric range. Authored JS/modules and dynamic loading remain source-preserved and disabled. Compiler ceilings are 32 MB input, 40 MB expanded and 2 MB entry HTML, below the original target. [Support matrix](decisions/s07-interactives.md).

- **Purpose/interaction:** choose HTML and optional companion folder; inspect dependencies, place, interact, fullscreen and restore.
- **Behavior/states:** inventory/permission-needed/preview/missing-assets/placed/interactive/error. Trusted source does not waive isolation. HTML limit 60 MB; proposed package caps in product requirements.
- **Input/output/dependencies:** HTML/CSS/JS/media/font package → immutable asset graph and isolated runtime; asset bundler, embed host, archive.
- **Edges:** relative CSS URLs, dynamic JS URLs, missing/oversized assets, path traversal, remote resources, runaway simulation.
- **Acceptance/test:** fixture with relative image/CSS/font/video works after offline restore; each source asset stored once; dynamic references that cannot be bundled are reported, not claimed complete. S/C/B/L. D E08/E15.

### F24 — Predict-observe-explain

- **S07 status** Manual local workflow implemented. Native rounds retain 2–5 options, counts, locked predictions, observation, explanation and reset epochs through reload/archive. Supported HTML controls open from Observe. Phone participation remains assigned to classroom milestones.

- **S11 status** Separate classroom phone voting is live and functionally tested with a mobile browser context: one replaceable current vote per participant and round, server lock/reveal/reset, hidden observation/tally until release and separately labeled online/manual totals. The 20×60 capacity target and physical phone check remain open; S07's local manual rounds are preserved. This is a Noteboard policy, not verified reference parity.

- **Purpose/interaction:** attach 2–5 option prediction to a simulation, collect manual tallies; later accept QR votes; observe, explain and reset.
- **Behavior/states:** prepared/open/locked/observing/explaining/reset; observing locks votes before opening simulation. Keep manual and phone totals distinct, then combine visibly.
- **Input/output/dependencies:** question/options/votes → totals, percentages and optional board summary; simulation state; room module for phone votes.
- **Edges:** zero votes, change vote, reset while client reconnects, new question stale selection, offline teacher.
- **Acceptance/test:** one active device session has one current phone vote, may change before lock, and cannot read class counts; reset increments activity epoch; manual counting works offline. Browser identity is not a guarantee of one human per vote. M/R/B/S. D E22/E23.

## Persistence and shell contracts

### F25 — Autosave/recovery

- **Purpose/interaction:** continue locally and reopen the last durable lesson after restart.
- **Behavior/states:** dirty/saving/saved-on-device/blocked/recovery-available; show last durable time. Journal commit and asset reference update are atomic; checkpoint in the background.
- **Input/output/dependencies:** completed commands → IndexedDB journal/checkpoint; Dexie, immutable assets and migration logic.
- **Edges:** process kill, quota/storage denial, multiple tabs, migration interrupted, account switch later.
- **Acceptance/test:** every acknowledged durable edit survives forced restart; blocked save never reports saved; a second tab is read-only unless ownership is handed over. L/B. D E09/E14; implementation approach proposed.

### F26 — Portable archive/restore

- **Purpose/interaction:** export `.teachboard`, choose/download/share a backup, validate/open it on another device.
- **Behavior/states:** preparing/ready/download-started/failed/validating/restored; a browser download action is not proof the user retained the file. Manifest declares schema, hashes, assets and original scene data.
- **Input/output/dependencies:** semantic lesson + referenced assets → original archive; archive codec, checksum, migrations.
- **Edges:** future version, corrupt zip/hash, missing assets, traversal paths, source duplication, cancelled share, huge archive.
- **Acceptance/test:** reopen preserves supported objects/docs/math/embed sources with zero external asset dependency; secrets/room credentials excluded; rejected restore leaves current lesson unchanged. No NBINK support claim until U06 is resolved with authorized samples/specification. L/C/S. D export concept E09/E15.

### F27 — Image and PDF export

- **Purpose/interaction:** export selected area/page/all pages with annotations and declared scratchpad scope.
- **Behavior/states:** choosing/rendering/ready/partial-content/error; preview page count and bounds. Use original PDF pages with vector annotations when possible; DOM/math blocks render through a separate layout path.
- **Input/output/dependencies:** immutable export snapshot/options → PNG or PDF; export adapters, fonts, PDF library, math rendering.
- **Edges:** rotated source pages, embed without snapshot permission, tainted external image, many pages, print margins.
- **Acceptance/test:** exported positions match source coordinates, page order is correct, absent interactive snapshots are disclosed before export. D PNG outputs E06/E41; general PDF export is a proposed target/U11. C/G/B.

### F28 — PWA and offline

- **Purpose/interaction:** install when supported, work with cached personal lessons offline, accept update after durable save.
- **Behavior/states:** online/offline/uncached-resource/update-ready/saving/reload-safe; no background update during a gesture. Local development fixtures do not model entitlement expiry. Final account/offline access rules must be resolved against F01 and the documented reference; no permanent expiry omission is approved.
- **Input/output/dependencies:** versioned app shell/cache plus local data → cached launch/update; service worker, assets, migrations.
- **Edges:** first visit offline, stale worker, new schema, interrupted update, missing external embed, unavailable storage persistence.
- **Acceptance/test:** cached app reloads and edits offline; uncached integration explains its network need; failed save prevents update reload. Reference offline access is documented as ≤24 hours and bounded by expiry, not verified. B/L/S. V disclosure E01; D E11/E14/E15.

### F29 — Settings, help and shortcuts

**S02 implementation:** Basic central shortcuts, contextual menus and tool discovery are implemented; full settings/help/reference inventory remains with S08. [Evidence](verification/s02/results.md).

- **Purpose/interaction:** change input, paper, touch sensitivity and confirmed teaching preferences; inspect shortcuts/help/context menus.
- **Behavior/states:** default/changed/restored/imported-settings/conflict; preferences distinguish device-local settings from lesson-carried settings. Proposed archive setting allowlist avoids overriding unrelated device choices.
- **Input/output/dependencies:** settings/commands → versioned preferences and menu state; shell, command registry, accessibility.
- **Edges:** shortcut in text/IME/frame, Escape nesting, right-click during text edit, long labels, 200% browser zoom.
- **Acceptance/test:** no shortcut captures typing; dialog traps and restores focus; every command has a discoverable pointer/keyboard route; native text context menu survives. B/A/P. D E03/E25/E27/E29/E43; full inventory U05.

## Hosted classroom contracts — later implementation stages

### F30 — Rooms, rosters and QR

S09 supplies production PostgreSQL-backed rooms, scoped invitations and participant sessions, lifecycle, stable roster/groups and REST/SSE replay. S10 extends that room foundation with submissions and capture. Hosted synthetic API replay and authorization checks passed. Physical QR scanning remains open. [Protocol](room-event-protocol.md) · [Current evidence](verification/s10/results.md)

- **Purpose/interaction:** teacher creates/resumes/refreshes room, selects group/individual mode, edits roster and displays participant QR.
- **Behavior/states:** creating/open/locked/reconnecting/expired/ended; persist room identity before showing QR. Stable participant IDs survive display renumbering. Individual limit target 60.
- **Input/output/dependencies:** teacher identity/roster → scoped room and short-lived participant session; auth, database and room module.
- **Edges:** empty roster, missing group, deleted group, stale QR, teacher restart, duplicate name, guessed room identifier.
- **Acceptance/test:** restarting retains room; refresh deliberately creates a new room; students never receive teacher control credentials; products remain attached to stable group IDs. Self-selecting a name alone is not identity proof; exact assurance policy awaits U12. S/R/B. D E18/E23/E32–E35.

### F31 — Submission and feedback

**Implementation status.** The deployed S10 API supports up to four normalized images per product, HTTPS links, multiple products, durable help and author-scoped feedback. Actual hosted tests accepted image and link products through Vercel, Render, Neon and private R2.

- **Purpose/interaction:** students submit multiple images/allowed links, ask for help; teacher replies and adds products.
- **Behavior/states:** draft/uploading/accepted/rejected/retrying/removed; success requires server acknowledgement. Outbox holds an idempotency key; locked room rejects late acceptance deterministically.
- **Input/output/dependencies:** media/link/help text → product/feedback records and durable events; room module, asset store and replay.
- **Edges:** upload completes after lock, response lost after commit, teacher offline, unsafe link, image EXIF, network drop.
- **Acceptance/test:** retries do not duplicate; teacher receives products submitted during restart; other rooms cannot list/download/comment; rejected request retains student's editable draft. R/S/B/C. D E18/E34/E41.

### F32 — Gallery, compare and board snapshot

**Implementation status.** S10 teacher UI uses stable IDs for gallery and comparison of two or three products, authorizes approved classroom publication and captures temporary ink in a durable board image. HTTPS link submissions open externally. Hosted classroom and physical-device validation remain open.

- **Purpose/interaction:** display a product, select peers to compare, open exhibition/gallery, annotate and place a snapshot on the lesson.
- **Behavior/states:** loading/displaying/comparing/annotating/exporting; frame focus/selection survives unrelated room updates. Public gallery exposes only teacher-approved data.
- **Input/output/dependencies:** permitted products and annotations → presentation view/immutable board asset; F31, engine/export.
- **Edges:** link denies framing, product deleted while shown, empty comparison, portrait phone image, inaccessible embed snapshot.
- **Acceptance/test:** comparison opens correct stable products; board snapshot captures annotations once and can undo/restore; reduced-motion mode removes travel. B/R/G/A. D E18/E41.

### F33 — Tasks, timer and lock

**Implementation status.** S10 local PostgreSQL tests cover common and group tasks, private teacher fields, database-clock timing and the concurrent lock/submit race. Timer expiry displays zero. Teachers control the submission lock independently.

- **Purpose/interaction:** set common/group task, focus question/private reference answer, start/pause/end timer, open/lock submissions.
- **Behavior/states:** draft/published/running/paused/locked/ended; update public task independently of private teacher fields. Server deadline and receipt time decide acceptance.
- **Input/output/dependencies:** task revisions/deadline/lock → public activity state plus teacher-only assessment configuration; room module/clock.
- **Edges:** teacher clock skew, simultaneous lock/submit, changed group membership, resumed tab, delayed publication.
- **Acceptance/test:** students see intended task version only; private answer never appears in student network payload; timer agrees after reconnect; lock races have one documented winner. R/S/B. D E18/E19/E41; exact timer behavior U13.

### F34 — Teacher phone capture

**Implementation status.** S10 implements separate capture QR grants, scoped phone sessions and explicit teacher insertion targets. Real phone camera behavior and the hosted upload path remain open.

- **Purpose/interaction:** teacher opens a separate capture QR, photographs a page, sends it to the board, rotates capture code.
- **Behavior/states:** pairing/ready/capturing/uploading/accepted/revoked; camera permission requested on the phone only when used.
- **Input/output/dependencies:** capture-scoped session/photo → stable image insertion event; room tokens, media validation and local board outbox.
- **Edges:** wrong/rotated code, denied camera, resend, teacher board closed, orientation/EXIF.
- **Acceptance/test:** capture token cannot administer room or impersonate a student; replay cannot duplicate board insertion; rotation revokes the previous token. R/S/C/B. D E23.

### F35 — Quiz import and question bank

**Current implementation:** S11 supplies the declared reviewed subset on the canonical production deployment, with local and hosted PostgreSQL and browser tests. Word fidelity, U14 parity, capacity and physical acceptance are separate. [Policy](decisions/s11-quiz-and-predictions.md) · [Results](verification/s11/online/results.md).

- **Purpose/interaction:** import/review Word questions and answer keys before publishing a quiz.
- **Behavior/states:** parsing/needs-review/ready/published; infer MCQ, TF subitems, short answers and essays using explicit rules and provenance, never unreviewed publication.
- **Input/output/dependencies:** DocumentModel and answer annotations → QuizDefinition with public/private projections; F15/F16 and quiz parser.
- **Edges:** shared stem/image, inline options, underlined answer labels, answer text in solutions, headings resembling options, comma decimals.
- **Acceptance/test:** reviewed fixture counts/types/solutions match expected output; TF subitems carry their stem; hidden explanations/key never serialize into public quiz payload. Q/C/S. D E36/E37/E38.

### F36 — Live Quiz operation

**Current implementation:** S11 supplies the declared reviewed subset on the canonical production deployment, with local and hosted PostgreSQL and browser tests. Word fidelity, U14 parity, capacity and physical acceptance are separate. [Policy](decisions/s11-quiz-and-predictions.md) · [Results](verification/s11/online/results.md).

- **Purpose/interaction:** proposed teacher start/join/answer/lock/finish/review workflow with explicit student receipt status and teacher results.
- **Behavior/states:** draft/lobby/running/locked/finished; exact pacing, leaderboard, scoring, retries and export are U14, not discovered. Baseline target uses server deadlines, private answers and teacher-marked essays.
- **Input/output/dependencies:** quiz definition, authorized answers → receipt and teacher report; room state, quiz scorer and export.
- **Edges:** duplicate answer/reconnect, question revision, exact deadline, malformed number, missing key, teacher offline.
- **Acceptance/test:** two isolated students cannot read each other's answers; server-side objective scoring is repeatable; essay remains ungraded until teacher marks it; no invented scoreboard shipped as parity. Q/R/S/A. D existence E36, remaining lifecycle U14.

### F37 — AI integration and secrets

- **Purpose/interaction:** teacher chooses provider/model, checks credentials and quotas, enables/disables tutoring.
- **Behavior/states:** unconfigured/checking/ready/rate-limited/unavailable/disabled; jobs have idempotent IDs, capped cost/time and explicit cancellation. No secret in local archives, student payloads or logs.
- **Input/output/dependencies:** secret reference/provider/model → capability check and bounded inference jobs; hosted gateway later.
- **Edges:** invalid key/model, provider refusal/timeouts, retry after charge, teacher disconnect, revoked key.
- **Acceptance/test:** disabling prevents new conversations; authorization/cost budget enforced server-side; all secret-leak tests pass. Reference claims local teacher BYOK execution; our secure server gateway is a proposed data-custody difference requiring decision U15 before release. S/E/R. D E16/E21.

### F38 — Adaptive tutor and teacher reports

- **Purpose/interaction:** student starts group/individual conversation, answers with text/formula/photo, checks transcription, receives prompts/feedback; teacher reviews individual/class summaries.
- **Behavior/states:** queued/asking/answering/evaluating/complete/failed; teacher selects 1–5 questions, proposed two conversation attempts. Know → understand → apply advances only on met criterion; retry level otherwise. Maintain concise teacher-only assessment reasons.
- **Input/output/dependencies:** minimized lesson focus/reference, answer/photo → validated structured response, visible transcription and teacher report; AI gateway, rubric/versioned state.
- **Edges:** adversarial answer, uncertain math/OCR, hallucinated reference answer, conflicting group answers, prompt injection, partial stream.
- **Acceptance/test:** approved evaluation corpus meets declared quality thresholds; no student names or private reports sent in student/provider fields; teacher approves generated reference answers and can correct assessment. E/S/B/C. D E16–E21.

### F39 — Rubrics, peer review and data controls

- **Purpose/interaction:** define 3–5 criteria, mark products, export grades, assign 1–2 peer reviews, approve publication, require sources, choose display names, end/delete room.
- **Behavior/states:** rubric-draft/marked/review-pending/approved/rejected/deleting/deleted; immutable rubric version and teacher moderation. Expiry uses inactivity, not a fixed lesson duration.
- **Input/output/dependencies:** rubric/reviews/source/privacy choices → teacher grades, moderated public subset and XLSX; room/assessment modules and cleanup worker.
- **Edges:** self-review, deleted group, formula injection in spreadsheet export, late AI job after deletion, backup retention.
- **Acceptance/test:** peer cannot publish unapproved review; source-required submit fails clearly; delete immediately revokes reads/writes and later erases assets within measured cleanup policy; no resurrected AI results. S/R/B/C. D E17.

### F40 — Learner caller

**Implementation status.** S10 uses a local roster and cycle, preserves stable identity for duplicate names and inserts results as native board text. Optional GroupHub import takes an authorized roster snapshot.

- **Purpose/interaction:** import/select local class list, call 1–4 learners, reset cycle and place result on board; keyboard route.
- **Behavior/states:** ready/calling/result/exhausted; no repeats within a cycle, store list/cycle locally. Presentational modes must respect reduced motion and mute.
- **Input/output/dependencies:** roster/random source → selected stable IDs and optional text objects; roster module/engine.
- **Edges:** fewer remaining than requested, duplicate names, list edited midcycle, all called, randomness replay tests.
- **Acceptance/test:** each eligible learner appears at most once before cycle reset; edits preserve valid remaining IDs; Space acts only when caller has focus. G/B/A/L. D E23.

## Additional authoring scope: browser slides

### F42 — Browser slide presentation

- **Implementation status:** partial. S05A imports local PPTX with original bytes, bounded slide geometry and build metadata, presents supported timed visibility with editable annotations, restores from a lesson archive and exports annotated static PNG/PDF. Diagnostics cover unsupported source elements and effects. See [supported feature matrix](decisions/s05a-powerpoint.md) and [verification](verification/s05a/results.md).
- **Purpose/interaction:** inspect and reproduce supported web PPTX import, slide navigation, build/reveal order and annotation/snapshot behavior. Native Windows COM/Office execution is outside web scope.
- **Behavior/states:** validating/loading/preview/presenting/build-step/unsupported; derive supported build order from source metadata, including initial with/after-previous content where established. Do not promise full desktop PowerPoint fidelity.
- **Input/output/dependencies:** PPTX/source media and supported animation descriptors → SlideDocument, diagnostics and stable slide objects; local converter evaluated in S00, document/assets/export and teaching controls.
- **Edges:** unsupported media/fonts/animation, notes, malformed ZIP, legacy PPT, external linked assets and hidden slides. Exact current behavior is U18.
- **Acceptance/test:** approved fixture slides preserve supported geometry/order after restore; unsupported constructs are diagnosed; initial automatic builds do not consume an extra Next action. A flattened PDF fallback does not satisfy required interactive build parity. C/B/G/L. D E41/E45; current web subset requires direct inspection.

## Conditional multiplayer scope

### F41 — True real-time board coauthoring

The 10 November public Chrome visit verified the reference sign-in entry only. Simultaneous editing remains unknown. No multiplayer drawing architecture is implemented or claimed. [Investigation](hosted-architecture.md#f41-decision)

- **Purpose/interaction:** investigate whether multiple teachers/students actually edit the same scene, rather than submit separate work.
- **Behavior/states:** U. No cursors, CRDT, shared history or offline merge behavior has been verified or documented in the inspected sources.
- **Input/output/dependencies:** required evidence: two editors, roles, concurrent same-object edits, reconnect and undo; architecture decision only after evidence/product scope confirmation.
- **Edges:** concurrent move/delete, permission revoke, offline merge, asset ownership and history locality.
- **Acceptance/test:** S09 records “required” with a separate designed/tested protocol or “not established/not in release” with rationale; S13 cannot claim coauthoring parity without demonstration and R/S/H tests. A multi-client submission demo does not satisfy this feature.
