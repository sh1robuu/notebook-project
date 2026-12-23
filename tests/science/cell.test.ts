import { test } from "node:test";
import assert from "node:assert/strict";
import { checkpoint } from "../../src/modules/science/checkpoint.ts";
import { home } from "../../src/modules/science/types.ts";
const state = {
  version: 1,
  id: "cell-atlas",
  p: { plant: 1, index: 7, mask: 255 },
  time: 0,
  speed: 1,
  view: home,
  graph: true,
  notes: { yes: 0, no: 0, question: "", explanation: "" },
};
test("Cell diagrams remember visible parts and the selected question for each cell type", () => {
  assert.ok(checkpoint(JSON.parse(JSON.stringify(state))));
  assert.ok(checkpoint({ ...state, p: { plant: 0, index: 4, mask: 31 } }));
  assert.ok(checkpoint({ ...state, p: { plant: 1, index: 0, mask: 0 } }));
});
test("Cell diagrams reject out-of-range parts and invalid or unrelated saved data", () => {
  for (const p of [
    { plant: 0, index: 5, mask: 0 },
    { plant: 0, index: 0, mask: 32 },
    { plant: 1, index: 8, mask: 0 },
    { plant: 1, index: 0, mask: 256 },
    { plant: 1, index: -1, mask: 0 },
    { plant: 1, index: 0, mask: -1 },
    { plant: 1, index: 2.2, mask: 0 },
    { plant: 1, index: 2, mask: 1.5 },
    { plant: 2, index: 0, mask: 0 },
    { plant: 0, index: 0 },
    { ...state.p, extra: 0 },
  ])
    assert.equal(checkpoint({ ...state, p }), false, JSON.stringify(p));
  assert.equal(checkpoint({ ...state, samples: [] }), false);
  assert.equal(checkpoint({ ...state, diagram: {} }), false);
});
