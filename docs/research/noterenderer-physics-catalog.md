# Physics catalog · 2026-12-23

Each NR-PHY row inherits DOCUMENTED behavior from the linked guide section. Grade numbers in the experiment table follow the guide. A star means a listed 3D option. Other grades, A–E classifications, suggested scientific checks, complexity and priority are INFERRED. S/M/L indicate bounded change, substantial editor or model, and multi-part investigation. P0–P3 follow the [plan](../plans/s14-science-studio-master-plan.md). Baseline is S13 with no native equivalent unless indicated. Generic ink, graphs and external material cannot execute these experiments. The gap column specifies the work beyond that baseline. [Comparison](noterenderer-comparison.md) separates emerging S14 code.

## Editor workflows

A produces an editable illustration, B recalculates a diagram, C evolves physical state over time, D runs an apparatus or measurement investigation and E embeds independently governed content. Classification is for proposed implementations. No measured numerical accuracy is attributed to the vendor. For all editors insertion and double-tap editing are documented where marked R. Playback, independent snapshots, precise storage format, offline guarantees and device-specific input parity are UNKNOWN unless stated. Reject malformed inputs before replacing a drawing. A diagram value may be an annotation.

|ID and guide|Grade / type|Teacher input → output|State and limits|Equivalent → gap|Cost / priority|Acceptance|
|---|---|---|---|---|---|---|
|NR-PHY-001 [Circuit](https://noterenderer.io.vn/huong-dan#muc-25-5)|8–12 A|Place components, rotate 90°, wire terminals, label nodes and toggle switch|R, 32×20 grid|Lines → attached wires|M P1|Move meter, delete, undo, recover both leads. No inferred current|
|NR-PHY-002 [Forces](https://noterenderer.io.vn/huong-dan#muc-25-6)|10 B|Choose support, slope 5–60°, pull vector ends, resolve on axes|R, relative lengths|Arrows → local basis|M P1|30° gives half weight downhill, gravity stays vertical|
|NR-PHY-003 [Rays](https://noterenderer.io.vn/huong-dan#muc-25-7)|7–12 B|Drag source, vary lens f 4–20 cm, mirror angle or indices, reveal angles, image, prism deviation|R, focal singularity|Lines → ray intersections|L P1|At 2f magnification −1, at f parallel rays|
|NR-PHY-004 [Graph](https://noterenderer.io.vn/huong-dan#muc-25-8)|7–12 B|Enter points, phase or gas parameters, label axes and inspect guides|R as function, bad input blocks insertion|F19 → unit templates|M P1|Negative velocity gives signed area|
|NR-PHY-005 [Wave drawing](https://noterenderer.io.vn/huong-dan#muc-25-9)|11 B|Phases, λ count, free end, displacement, mass or length → resultant, nodes, speed vectors, period|R, instantaneous|Shapes → phase geometry|M P1|Equal opposite phasors cancel, no defined resultant angle|
|NR-PHY-006 [Fields](https://noterenderer.io.vn/huong-dan#muc-25-10)|11–12 B|Pick charges, plates, magnets, wire or coil, density and polarity → oriented curves|R|Curves → field tracing|L P2|Reverse current reverses arrows, stop near singularities|
|NR-PHY-007 [Hand rules](https://noterenderer.io.vn/huong-dan#muc-25-10)|12 B|Adjacent §25.10a, rotate hand, predict force, pole or field before revealing|Save UNKNOWN|None → 3D directions|L P2|Reverse I reverses F for fixed transverse B|
|NR-PHY-008 [Constants](https://noterenderer.io.vn/huong-dan#muc-25-11)|7–12 A|Filter by subject or unaccented text, toggle rounding, insert selected rows|R|Text → cited values|S P2|Preserve units and distinguish local g from defined constants|
|NR-PHY-009 [Apparatus](https://noterenderer.io.vn/huong-dan#muc-25-15)|7–12 A|Arrange vessels, stand, lamp or microscope, turn by 15°, set fill, name and crop|R|Images → parts|M P2|Reopen rotated vessel without clipping|

## NR-PHY-010 · [Experiment player](https://noterenderer.io.vn/huong-dan#muc-25-4) · grades 7–12 · D · L P0

DOCUMENTED common contract for every row below. Select a subject and conditions, predict, play, pause, step by stage, seek or run at 0.5×, 1× or 2×. Magnify locally to 300%. A caption and applicable readings accompany each stage. Insert a writable frame, double-tap to recover conditions and time, resume and replace it. On supported scenes the 3D angle returns too. Windows, macOS, iPad and Android are named. Unsupported 3D falls back to 2D. Offline per experiment, export reactivation, raw data download, random seeds, measurement uncertainty and precise error messages are UNKNOWN. F23 lacks a native checkpoint. Acceptance requires no camera leak, exact paused reopen, reversible update, recovery after lost graphics context and rejection of nonfinite or out-of-range values without losing work.

The next 42 IDs follow the source order. Each uses the preceding source URL and state contract. Final two columns describe proposed model limits and tests. Qualitative D runs must disclose scripted outcomes. Do not infer continuous solvers from readouts.

|ID|Grade / type / cost / priority|Experiment and settings → observation|Gap and model boundary|Acceptance|
|---|---|---|---|---|
|NR-PHY-011|7 D M P2|Fork 256/512 Hz, strike strength → air compression and scope|Linear acoustic trace|Double frequency halves period|
|NR-PHY-012|7 D M P1|Mirror 10–70° or candle 5–20 cm → protractor or image|Specular symmetry|Equal normal angles and depths|
|NR-PHY-013|7 D L P2|Magnet pair polarity → filings and compass *|Qualitative dipoles|Needle tangent to field away from zeros|
|NR-PHY-014|7 D M P2|Coil 50–200 turns, 0.5–2 A → clips *|Illustrate ampere-turns, avoid calibrated force|Open switch releases clips|
|NR-PHY-015|7,10 D M P1|Ramp 5–30° → gate clock and motion plots|Ideal ramp, AB/t is mean speed|30° gives g/2 acceleration|
|NR-PHY-016|8 D M P2|Water, oil or brine → scale and force arrows *|Displaced volume only|Immersed reading falls by ρgV|
|NR-PHY-017|8 D M P1|10 and 20 Ω lamps, 6 V series or parallel → meters|Fixed ohmic network only|Source 0.2 or 0.9 A respectively|
|NR-PHY-018|8 D L P2|Copper, iron, glass or water → wax release or circulation|Qualitative transfer|Separate solid conduction from bulk flow|
|NR-PHY-019|8 D M P2|Heat ball or bimetal → fit or bend|Differential expansion|Bends toward lower expansion side|
|NR-PHY-020|9 D M P1|Air, water or glass, direction, 0–80° → transmitted angle or TIR|Snell law|Critical ray grazes, above it none transmits|
|NR-PHY-021|9 D L P2|White/red beam, apex 40–60° → spectrum and deviation *|Wavelength dependent index|Normal dispersion gives violet greater deviation|
|NR-PHY-022|9 D M P1|Converging/diverging, f magnitude 10 cm, distance 5–40 cm → screen and image *|Thin lens|At 30 cm converging gives 15 cm, diverging virtual|
|NR-PHY-023|9 C L P2|Damped swing, lift 1–5 m or pull 2–10 N → energy bars|Energy balance|Without drag and after release K+U constant|
|NR-PHY-024|9 D M P1|5–30 Ω, voltage steps 1.5–6 V → I versus U|Ohmic load|10 Ω at 6 V gives 0.6 A|
|NR-PHY-025|9,12 D L P2|100–400 turns and magnet speed → signed trace *|Faraday, specify circuit resistance|Held flux yields zero emf|
|NR-PHY-026|9,12 C L P2|Coil rate → needle and sinusoidal emf *|Uniform rotating loop|Peak emf at flux zero|
|NR-PHY-027|10 C M P1|0–15 m/s, 0–90°, 0–10 m → fall, horizontal or oblique tracks, velocity, peak and range *|Ballistic to first impact|Horizontal and dropped objects land together, angle hidden at rest|
|NR-PHY-028|10 D M P1|Cart 0.2–1 kg, hanger 0.02–0.1 kg → gate time|Ideal rope and pulley|From rest 2s/t² = mg/(M+m)|
|NR-PHY-029|7,10 C M P1|0–4 m/s, ±1 m/s² → second marks, distance, speed, acceleration|Stop at zero when braking|2 m/s at −1 m/s² stops after 2 m|
|NR-PHY-030|10 C M P1|10–45°, μ 0–0.8, mass and signed speed → force arrows and velocity|Friction against slip|At rest tan θ ≤ μ holds, changing mass leaves a fixed|
|NR-PHY-031|10 C M P2|Two 0.1–1 kg loads → pulley motion and tension|Ideal Atwood pair|Equal masses give a=0 and T=mg|
|NR-PHY-032|10 C M P2|Cart, expelled mass, 2–10 m/s → recoil|Common inertial frame|Final momenta cancel from rest|
|NR-PHY-033|10 D M P2|Surface and 0.2–1 kg block → force peak then sliding|Distinct static and kinetic coefficients|Sliding force divided by normal gives μk|
|NR-PHY-034|10 D M P1|1–5 N pair, 30–150° → third scale and parallelogram|Vector sum|3 N perpendicular to 4 N gives 5 N|
|NR-PHY-035|10 D M P2|50–200 g at 5–30 cm → lever and torques *|Perpendicular arms|50 g at 30 cm balances 100 g at 15 cm|
|NR-PHY-036|10 C M P2|Elastic or sticking carts, second mass 0.25–1 kg → velocities, momentum, K|Isolated 1D pair|Conserve momentum in both, K only for elastic relative impact|
|NR-PHY-037|10 D M P1|20–60 N/m, 1–4 weights of 50 g → ruler and force plot|Hooke linear region|Double load doubles extension|
|NR-PHY-038|11 C L P1|Mass or length, series or parallel springs, damping → trace and period *|Small angle, linear springs|Identical springs yield k/2 or 2k. Quadruple length doubles undamped period|
|NR-PHY-039|11 C L P2|Drive 0.4–1.6 Hz, drag → amplitude curve|Guide peaks at 1 Hz, real displacement peak depends on damping|More damping reduces peak near resonance|
|NR-PHY-040|11 C L P2|Two sources 4–10 cm apart, 10–30 Hz → maxima *|Coherent in-phase waves|Equal paths constructive|
|NR-PHY-041|11–12 D L P2|Color, slit spacing and screen distance → fringe ruler *|Far field, small angles|Double D doubles monochromatic spacing|
|NR-PHY-042|11 C M P1|5–30 Hz driver → incident and reflected waves, nodes, λ|Fixed boundary|Fixed end always zero, v=fλ|
|NR-PHY-043|11 D M P2|400–1000 Hz speaker, piston → loudness peaks|Closed tube|Adjacent peaks separated by λ/2|
|NR-PHY-044|11 C M P2|1–4 kΩ, 1000 µF, 6 V → switch, voltage and current|Ideal RC|After one time constant charge reaches 63.2%|
|NR-PHY-045|11 D M P2|0.5 or 2 Ω internal resistance, vary load → U,I pairs|Linear source|Slope −r and intercept E|
|NR-PHY-046|12 D M P2|0.1–0.3 kg ice and 500 W → joules, plateaus|Pure water at 1 atm|Fusion duration mLf/P|
|NR-PHY-047|12 D M P2|Oil or water, mass and 100 W → thermal slope|Lossless calorimetry|Double mass halves slope|
|NR-PHY-048|12 C L P2|Temperature choice and molecules toggle → smoke tracks *|Stochastic diffusion|Seeded repeat, ensemble mean squared displacement grows with time|
|NR-PHY-049|12 D M P1|0–100 °C, compress 40 to 10 mL → gauge, isotherm *|Fixed n,T|Quarter volume quadruples absolute pressure|
|NR-PHY-050|12 D M P1|10–20 mL at 20 °C, heat to 80 °C → volume vs K *|Fixed n,p|Volume ratio 353.15/293.15|
|NR-PHY-051|12 D M P2|2–8 cm wire, 0.5–2 A → scale, force plot *|Perpendicular field|Doubling current doubles force|
|NR-PHY-052|12 C M P2|400 nuclei, 1–3 min half-life → survivors|Independent decay|Mean near 50 after three half-lives over many runs, no exact single-run requirement|
