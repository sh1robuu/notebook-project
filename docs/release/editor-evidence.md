# S13 editor evidence

The original NoteRenderer reference was absent from the S13 attachment directory. The baseline comes from the stored S09.5 teaching workspace and paper reviews. No pixel match is claimed.

## Editor changes

The active drawing tool has a filled accent and selected ink has a separate ring. Tablets show ink and widths directly from 756 CSS pixels up. Compact screens keep the palette within the teaching disclosure. Math and simulation actions keep their accessible names with compact icons. Study support uses a distinct book icon. Keyboard shape selection returns to Shapes. Leaving the adaptive menu by Tab closes it. Escape dismisses nested settings first.

## Chrome observations

Local Vite with the S095 configuration. Full viewport captures and composites are local under `tmp/s13-editor/`. Reviewed `initial.png` and `screens.png`. The initial 691 touch run overflowed the drawing row by 35 pixels. After changing the breakpoint, `touch.log` records matching scroll and client widths at 320, 390, 691 and 756. The following board dimensions were measured in CSS pixels with a real pointer stroke.

| Viewport | Writing surface |
| --- | --- |
| 1920 x 1080 | 1788 x 957 |
| 1440 x 900 | 1308 x 777 |
| 1366 x 768 | 1234 x 645 |
| 1280 x 800 | 1148 x 677 |
| 1024 x 768 touch | 1024 x 633 |
| 390 x 844 touch | 390 x 712 |

`tests/e2e/s13-editor.spec.ts` passed both focused Chrome tests. The shape focus assertion reproduced the defect before the fix. The S095 capture flow recorded graph, calculator, simulation, settings, export, PDF, Word and PPTX views and a mobile math dialog. Its metrics recorded no runtime errors. The broader concurrent regression run experienced intermittent navigation, timing and editing failures during shared development. It is excluded from a full release pass claim. Physical stylus and classroom hardware remain unverified.
