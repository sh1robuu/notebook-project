import { test } from "node:test";
import { strict as assert } from "node:assert";
import { planGap } from "../../src/modules/board/page-gap.ts";
import { defaultNotebookPaper } from "../../src/modules/workspace/lesson-view.ts";
const paper = defaultNotebookPaper();
const above = { id: "shape:a" as const, top: 32, bottom: 100, locked: true };
const below = { id: "shape:b" as const, top: 100, bottom: 930, locked: false };
const layout = { items: [above, below], links: [] };
test("Move only lower objects and keep custom paper metadata intact", () => {
  assert.deepEqual(planGap(paper, layout, 100, 112), {
    move: [below.id],
    paper: { ...paper, height: 1072 },
  });
  assert.equal(paper.height, 960);
  assert.deepEqual(planGap(paper, layout, 960, 40), {
    move: [],
    paper: { ...paper, height: 1000 },
  });
});
test("Reject cuts through content, locked shapes below and cross-cut bindings", () => {
  assert.ok("error" in planGap(paper, layout, 101, 112));
  assert.ok("error" in planGap(paper, layout, 0, 20));
  assert.ok(
    "error" in
      planGap(paper, { ...layout, links: [[above.id, below.id]] }, 100, 20),
  );
});
test("Reject imported pages, invalid lengths, invalid cuts and page overflow", () => {
  for (const height of [NaN, Infinity, -1, 0, 1.3, 99041])
    assert.ok("error" in planGap(paper, layout, 100, height));
  for (const cut of [NaN, Infinity, -1, 961])
    assert.ok("error" in planGap(paper, layout, cut, 1));
  for (const kind of ["pdf", "pptx"] as const)
    assert.ok("error" in planGap({ ...paper, kind }, layout, 100, 20));
});
