# Noteboard comparison · 2026-12-23

S13 fbb702d is the fixed baseline. DOCUMENTED vendor behavior comes from the [guide](https://noterenderer.io.vn/huong-dan). Local findings are code inspection. No deploy claim follows from a file existing.

|Workflow|Existing code under src|Decision and risk|
|---|---|---|
|§§4–9,37–38 subject and page selection|app/Toolbar.tsx and modules/workspace/schema.ts|Keep page tools reachable. Subject filters must never purge hidden drawings. Separate sheet organization from scratch space.|
|§§23–25 graphs|app/math/GraphDialog.tsx, VariationDialog.tsx, modules/math/plot.ts|Reuse expression limits and axes. Validate SI conversions and discontinuities before adding templates.|
|§25.4 teaching run|modules/interactive/prediction.ts and app/interactive/HtmlSimulation.tsx|Keep predictions independent. A sandboxed type E embed cannot serialize arbitrary run state. Native C/D need time, conditions and view.|
|§§25.5–15 editable drawings|modules/math/MathFigureShape.tsx and modules/pdf/export-editor.tsx|Preserve typed metadata on the board and flatten export. Check resize, undo and reopen after backup.|
|§25 chemistry and biology|Math figures and generic shapes|No audited native reaction or genetics engine at baseline. Validate conservation and domain assumptions before offering P3.|

S14 changes inspected separately include c6f304c in modules/science/dynamics for motion, incline, oscillation, waves and gas, 0c60556 in science/diagram.ts for terminal-linked diagrams and ee0a20b in science/optics for rays, fields and hand rules. None proves complete coverage of the 42 lab rows. A pulley symbol has no mass dynamics. A ray construction lacks a movable screen experiment.

## Independent scientific checks

Use [OpenStax College Physics 2e](https://openstax.org/details/books/college-physics-2e) chapters 2–10 for motion and conservation, 13–17 for absolute temperature, heat, waves and sound, 18–23 for fields and circuits, 25–27 for rays and interference and 31 for decay. Check [NIST CODATA](https://physics.nist.gov/cuu/Constants/) for units, uncertainty and revision before rounding. Distinguish classroom g from a universal measured constant. Test event boundaries, dimensional consistency, invalid domains and multiple time steps independently of pixels. For ideal gas comparisons fix amount, convert Celsius to kelvin and use absolute pressure. A visual particle sample does not establish a molecular solver.
