import assert from "node:assert/strict";
import test from "node:test";
import { bounded, checkpoint } from "../../src/modules/science/checkpoint.ts";
import {
  elapsed,
  home,
  defaults,
  invalid,
} from "../../src/modules/science/types.ts";
import { dynamics } from "../../src/modules/science/dynamics/index.ts";
import { optics } from "../../src/modules/science/optics/index.ts";
test("absolute clock bounds and strict checkpoint validation", () => {
  assert.equal(elapsed(0, 600, 0.5, 3), 0.3);
  assert.equal(elapsed(0.2, 5000, 2, 4), 4);
  for (const m of [...dynamics, ...optics]) {
    const p = defaults(m);
    assert.ok(!invalid(m, p), m.id);
    const state = {
      id: m.id,
      p,
      version: 1,
      time: 0,
      speed: 1,
      view: home,
      graph: true,
      notes: { question: "", explanation: "", yes: 0, no: 0 },
    };
    assert.ok(checkpoint(JSON.parse(JSON.stringify(state))), m.id);
    for (const extra of [
      { version: 2 },
      { speed: -1 },
      { view: { ...home, zoom: Infinity } },
      { time: -2 },
      { notes: { ...state.notes, question: "a".repeat(501) } },
      { p: { constructor: 12 } },
      { script: "bad" },
    ])
      assert.ok(!checkpoint({ ...state, ...extra }));
    assert.ok(!bounded({ ...state, id: "a".repeat(33000) }));
    for (const field of m.fields)
      for (const n of [NaN, Infinity, field.min - 1, field.max + 1])
        assert.ok(invalid(m, { ...p, [field.key]: n }));
  }
});
