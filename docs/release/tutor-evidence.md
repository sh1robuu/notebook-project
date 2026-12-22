# S13 tutor and assessment evidence

22 December 2026. Chrome, one Playwright worker, loopback ports 5254 and 8796, local OIDC and local storage. No hosted AI or paid calls.

`node node_modules/@playwright/test/cli.js test -c playwright.s12.config.ts --reporter=list --timeout 225000` passed 3 with 1 mode-specific skip. Repeating with `S12_BROWSER_PROVIDER=none` passed 3 with the complementary skip. An earlier run was affected by a concurrent stylesheet edit and another timed out during grade release. The final runs used an increased overall test timeout with no retries. `node --check tests/s12/classroom.spec.ts` and `tsc --noEmit` passed.

Local logs are `tmp/tutor-final.log` and `tmp/tutor-off-final.log`. Screenshots under `docs/verification/s12/browser/` include `tutor-setup.png`, `tutor-results.png`, `tutor-math.png`, `tutor-photo.png`, `rubric.png`, `provider-unconfigured-390.png`, `student-tutor-released-390.png` and `assessment-peer-390.png`. Screenshots, traces and grade workbook remain uncommitted because they may contain room identifiers.

The phone test checks approval invalidation, two rendered math lines, replacement photo invalidation, corrected transcription submission, teacher review, release and private criteria. Both configurations cover privacy controls, rubric publication, manual grade release, moderated revisions and workbook download. The provider-off test checks manual controls. Visual review covered setup, math, transcription and results. The fixture cannot establish OCR accuracy, pedagogical quality, pricing, real provider reliability or physical mobile camera behavior. Limits reflect server request counters. No additional spending cap or production provider integration was implemented.
