# S14 Science Studio release review · 23 December 2026

Branch codex/s14-science-studio from S13 fbb702d. Local candidate. No push, database migration or production deployment. [Protected static preview](https://notebook-project-kglfwkujc-sh1robus-projects.vercel.app/app) reached READY with no production target. Access requires Vercel sign-in. The preview does not deploy the classroom service. Hosted interactions and physical tablet testing remain open.

## Evidence and scope

[Guide and store audit](../research/noterenderer-deep-audit.md) · [Feature IDs](../research/noterenderer-feature-catalog.md) · [42 physics entries](../research/noterenderer-physics-catalog.md) · [Comparison](../research/noterenderer-comparison.md) · [Licensing](../research/science-tool-licensing.md) · [Plan](../plans/s14-science-studio-master-plan.md). Vendor documentation and direct observation are distinguished. The 103 listed experiments differ from the advertised 104. No proprietary assets or external simulation embeds. The reference write-up continued alongside engineering after the initial guide review.

Use the flask in teaching tools. Pick a subject, search or star a tool. Choose Chuyển động, pause the projectile, set the launch angle and step through the flight. Record local prediction votes and discuss the measurements. Chèn vào trang creates an editable still. Pen marks remain independent. Select Sửa thí nghiệm or double-click for the saved state. Chèn ảnh tĩnh creates an independent flattened copy. Keep the .teachboard original for future edits.

## Tested scope and limits

The 12 models include motion in five modes, incline friction, spring, pendulum, travelling and standing waves, ideal gas, reflection/refraction, lens, electric and magnetic fields and the hand rule. The latter five use adjustable 3D diagrams. Circuit and apparatus are SVG diagrams with editable elements. Circuit values are entered manually. Six NIST constants are selectable. Math uses the existing graph tool. Chemistry and biology have limited shared tools. No S11 response sync.

[Desktop montage](../verification/s14/review.png) · [Phone viewport](../verification/s14/mobile.png). Desktop Chrome checked catalog, motion prediction, insertion, archive, reload, editing, undo/redo, circuit and static copies. [Annotated PDF](../verification/s14/annotation.pdf) passed the pen and PDF flow. Production preview tests replaced unstable Vite development worker runs. TypeScript, server build, full client build, 280 Node checks, seven integrated scenarios and offline PWA recovery passed. Lazy Studio JS 627 kB, 165 kB gzip. No physical stylus or cross-browser certification.

Scientific oracles and tolerances live in tests/science/{dynamics,optics,diagram,checkpoint}.test.ts. See explicit field ranges in model definitions. Fixtures cover gravity, impact, friction, Hooke, pendulum, harmonics, gas, Snell, thin lens and vector direction. Small angles limited to 12 degrees. Gas particles illustrate motion. Measurements are analytical. Samples do not certify every parameter combination.

## Follow-up gates

The new dense-ink benchmark did not produce verified replacement results. Retain the S13 p95 range of 27.9–34.5 ms for 10,000 strokes. The 16.7 ms goal remains open. Four science browser flows passed. See the [classroom report](./n06-local-load.md). With 1,220 local SSE connections the last p95 visibility after acknowledgement was 940 ms for quiz and 1,175 ms for prediction. Command acknowledgement took 11.5 s and 25.0 s at p95. Large-room rollout remains gated on write throughput and hosted replay testing.

Both hosted readiness routes returned HTTP 200 JSON on direct and scripted checks. Run node scripts/check-readiness.mjs for bounded retries. A prior HTML 429 cannot be attributed to the app from these traces. No change to hosting rate limits or production services.

Small follow-ups include numeric input polish and additional language coverage. Medium work includes dedicated subject toolbar customization, graph templates, S11 poll linkage, and full mobile and pen checks. Larger work includes circuit solving, chemistry and biology models, larger-class writes and dense ink. Each needs domain and browser fixtures. Third-party content requires separate terms review.

Motion and wave numerical comparisons use an absolute 1e-9 tolerance. Browser measurements came from local Chrome. The offline runner needed the installed system Chrome executable. The initial 5 s dense import assertion timed out. See the [progress log](../plans/s14-progress.md) for commit IDs.
