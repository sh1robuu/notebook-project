# S13 parity audit

V means verified reference behavior, D documented, I inferred and U unknown. E numbers follow the [matrix](../feature-parity-matrix.md). Owners are under `src/modules`. Tests identify coverage by filename stem or directory. S11 indicates the production baseline only. No S13 promotion or full parity acceptance.

Seven local parity-release cases passed, including archive recovery, isolation, review, grading, quiz reconnect and revocation. The renderer crash check passed. N06 failed at 20 rooms of 60. The initial security run passed 36 of 37 with a legacy room-end failure. After checking migration 011, the corrected revocation and reopen assertions passed with the full 37 of 37.

F41 remains undecided. The classroom submission and quiz flows exchange products and receipts. Writer fencing protects local saves. Neither establishes shared board edits. Keep coauthoring unimplemented pending reference evidence and a product decision.

|ID|Name|Reference|Owner|Status|Interactions|Persistence|Error or boundary|Coverage|Deployment|Limits|Acceptance|
|---|---|---|---|---|---|---|---|---|---|---|---|
|F01|Account, sign-in, entitlement|V entry only; D E01/E10/E14/E31/E44; conflicts unresolved|classroom|Subset|Sign in and manage rooms|Account session|Expired access|s09-classroom-client|S11|Entitlement rules unknown|Open|
|F02|Pen/highlighter and stroke quality|D E03/E04/E30|board|Subset|Draw and highlight|Vector strokes|Cancelled stroke|input|S11|Physical pressure|Open|
|F03|Pen/touch arbitration|D E03/E25|board|Subset|Pan or write by touch|Strokes only|Pointer loss|input|S11|Real palm rejection|Open|
|F04|Erasers and quick erase|D E04/E27/E43; geometry U|board|Subset|Erase whole or split strokes|Remaining geometry|Fragment limit|eraser-capacity|S11|Hardware switching|Open|
|F05|Undo/redo|D E03/E04/E28|board|Subset|Undo and redo|Session history|Empty history|whiteboard|S11|No history on reload|Open|
|F06|Selection and object manipulation|D E03/E27|board|Subset|Select and transform|Object transforms|Empty selection|s02-editing|S11|Crossing brush only|Open|
|F07|Shapes and teaching instruments|D E04/E24/E30; full library U|board|Subset|Draw shapes and bind arrows|Native shapes|Invalid dimensions|s02-objects|S11|Instrument gaps|Open|
|F08|Text and equation objects|D E26/E28/E41|board|Subset|Edit rich text and equations|Text and formula|Invalid TeX|s02-objects|S11|IME coverage|Open|
|F09|Images and clipboard|D E28/E29; browser-specific formats U|media|Subset|Paste and drop images|Local assets|Clipboard denial|s02-clipboard|S11|Limited formats|Open|
|F10|Pan/zoom/navigation|D E03/E25/E30|board|Subset|Pan, zoom and fit|Page camera|Zoom bounds|geometry|S11|Physical pinch|Open|
|F11|Pages and paper|D E03/E04/E15; full page operations U|board|Subset|Order pages and extend paper|Page records|Last page deletion|s03-pages|S11|Extension semantics|Open|
|F12|Independent scratchpad|D E24/E39/E40/E41|board|Subset|Open and clear scratchpad|Separate store|Reset confirmation|s03-scratchpad|S11|Association unknown|Open|
|F13|Laser and presentation chrome|D E15; laser details U|board|Subset|Point and present|Laser transient|Fullscreen denied|s03-presentation|S11|Lifetime unknown|Open|
|F14|PDF rendering and annotation|D E05|pdf|Subset|Import and annotate|Source and marks|Password retry|parity-release|S11|No OCR|Open|
|F15|DOCX import and normalization|D E05/E29|documents|Subset|Import DOCX|Source and draft|Malformed package|s05-import-docx|S11|Layout fidelity|Open|
|F16|OMML/MathType/legacy graphics|D E05/E29/E37/E38|documents|Subset|Normalize equations|Source retained|Unsupported objects|s05-import-omml|S11|No full MathType|Open|
|F17|Word terminal|D E29; exact current UI U|documents|Subset|Edit semantic blocks|Draft|Parse diagnostics|s05-terminal|S11|UI equivalence|Open|
|F18|Staged teaching and block editing|D E26/E42/E43|documents|Subset|Compile and reveal|Compiled blocks|Reflow conflicts|s05-layout|S11|Corpus bounded|Open|
|F19|Function graphing|D E06|math|Subset|Plot and edit graphs|Math shapes|Invalid domain|parity-release|S11|Restricted grammar|Open|
|F20|Variation tables|D E06|math|Subset|Build variation tables|Table descriptor|Unsupported proof|s06-variation|S11|Restricted forms|Open|
|F21|Scientific calculator|D E12; operations U|math|Subset|Evaluate expressions|Session input|Domain errors|s06-calculator|S11|Operation set unknown|Open|
|F22|GeoGebra and GGB|D E07|interactive|Subset|Attach GGB material|Original asset|Execution blocked|s07-interactive|S11|No live state|Open|
|F23|HTML/material simulations|D E08/E15|interactive|Subset|Preview passive HTML|Bundle|External content blocked|parity-release|S11|No authored scripts|Open|
|F24|Predict-observe-explain|D E22/E23; distinct from quiz|interactive|Subset|Record POE rounds|Round records|Invalid phase|s07-prediction|S11|Phone scale open|Open|
|F25|Drafts, autosave, recovery|D E09/E14|workspace|Subset|Autosave and recover|Committed snapshots|Quota or writer conflict|storage|S11|Eviction risk|Open|
|F26|Portable lessons and restore|D E09/E15; NBINK format U|workspace|Subset|Restore .teachboard|Transactional archive|Invalid package|s08-archive|S11|No .nbink claim|Open|
|F27|PNG/PDF export|D PNG E06/E41; general PDF export U|pdf|Subset|Export PNG and PDF|Downloaded file|Cancellation|s04-export-cancel|S11|Raster fallbacks|Open|
|F28|PWA/offline/update|V install disclosure; D E11/E14/E15|pwa|Subset|Reopen cached shell|Device cache|Offline cache miss|s08-cache-policy|S11|First load online|Open|
|F29|Settings/help/shortcuts/menus|D E03/E25/E27/E29/E43; full list U|workspace|Subset|Change settings and view help|Local preferences|Shortcut focus guard|s08-preferences|S11|Platform gaps|Open|
|F30|GroupHub rooms/rosters/QR|D E18/E23/E32–E35|classroom|Subset|Join by code and manage roster|Room records|Expired code|rooms-integration|S11|Load target failed|Open|
|F31|Products, help, feedback|D E18/E34/E41|classroom|Subset|Submit work and feedback|Room products|Upload rejected|participation|S11|Media limits|Open|
|F32|Display/compare/gallery/snapshot|D E18/E41|classroom|Subset|Compare and insert work|Board copy|Missing media|s10-insertion|S11|Device coverage|Open|
|F33|Task differentiation/timer/locks|D E18/E19/E41|classroom|Subset|Assign and lock tasks|Server state|Late submission|participation|S11|Scale open|Open|
|F34|Teacher phone capture|D E23|classroom|Subset|Capture phone images|Room assets|Permission denied|capture-browser|S11|Physical camera|Open|
|F35|Live Quiz import/question bank|D E36/E37/E38|quiz|Subset|Review DOCX and reorder questions|Quiz draft|Invalid import|parity-release|S11|Subset grammar|Open|
|F36|Live Quiz conduct/results|D existence E36; lifecycle/results U|quiz|Subset|Answer and grade|Receipts and results|Locked answer|parity-release|S11|Load target failed|Open|
|F37|AI provider credentials/orchestration|D E16/E21; deployed web path U|classroom|Subset|Route tutor requests|Server config|Provider unavailable|provider|Local|External AI off|Open|
|F38|AI tutoring and assessment|D E16–E21|classroom|Subset|Review tutor suggestions|Review records|Rejected output|parity-release|Local|Fixture only|Open|
|F39|Rubrics, peer review, privacy|D E17|classroom|Subset|Moderate peer feedback|Rubric versions|Unauthorized access|parity-release|Local|Hosted review pending|Open|
|F40|Random learner caller|D E23|classroom|Subset|Draw learner names|Local roster|Storage failure|caller-storage|S11|Device coverage|Open|
|F41|Simultaneous board coauthoring|U; real-time submissions do not establish it|none|Absent|No shared editing|No shared log|Concurrent writes fenced|storage|None|Requirement unresolved|Undecided|
|F42|Local PPTX import, source-aware visibility builds, stable editable annotation pages, archive restore and static annotated export.|Partial. U18, full Office rendering and animation parity and device acceptance remain open.|pptx|Subset|Import and present slides|Slide assets|Unsupported content|s05a|S11|Limited fidelity|Open|
