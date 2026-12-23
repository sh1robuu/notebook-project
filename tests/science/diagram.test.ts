import test from "node:test";
import assert from "node:assert/strict";
import {
  connect,
  isDiagram,
  newDiagram,
  part,
  remove,
  pin,
  path,
  library,
} from "../../src/modules/science/diagram.ts";
test("all symbols survive JSON", () => {
  for (const lab of [true, false]) {
    const d = newDiagram(lab);
    d.parts.push(...library(lab).map((k, i) => part(i + 10, k, 200, 200)));
    assert.ok(isDiagram(JSON.parse(JSON.stringify(d))));
  }
});
test("anchors rotate and follow moves", () => {
  const p = part(1, "battery", 100, 100),
    q = { ...part(2, "ammeter", 300, 200), angle: 90 };
  assert.deepEqual(pin(q, 0), { x: 300, y: 150 });
  assert.equal(path(p, 1, q, 0), "M150 100H300L300 150");
  q.y += 50;
  assert.equal(path(p, 1, q, 0), "M150 100H300L300 200");
});
test("wiring integrity", () => {
  const d = newDiagram(false),
    { a, b } = d.wires[0];
  assert.equal(connect(d, b, a), d);
  assert.ok(isDiagram(remove(d, a.id)));
  assert.equal(remove(d, a.id).wires.length, 2);
  b.id = 123;
  assert.ok(!isDiagram(d));
});
test("invalid source", () => {
  const d = newDiagram(true);
  for (const patch of [
    { reading: 101 },
    { size: NaN },
    { color: "url(x)" },
    { kind: "constructor" },
    { angle: 450 },
  ])
    assert.ok(!isDiagram({ parts: [{ ...d.parts[0], ...patch }], wires: [] }));
});
