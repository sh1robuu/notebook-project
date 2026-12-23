import test from "node:test";
import assert from "node:assert/strict";
import { calculate } from "../../src/modules/math/calculator.ts";
import {
  formatResult,
  functions,
  numbers,
} from "../../src/app/math/calculatorKeys.ts";

test("Calculator integrates finite functions with nested arguments, signed bounds and angle units", () => {
  for (const [input, expected] of [
    ["∫(x^2;0;1)", 1 / 3],
    ["∫(2x;3;1)", -8],
    ["∫(root(8;3);0;π)", 2 * Math.PI],
    ["∫(sin(x);0;π)", 2],
  ] as const) {
    const r = calculate(input, "RAD");
    assert.equal(r.status, "supported");
    assert.ok(Math.abs(r.value.value - expected) < 1e-9);
  }
  for (const s of [
    "∫(1/x;-1;1)",
    "∫(x;1)",
    "∫(1;3;x)",
    "∫(sqrt(x);-1;0)",
    "∫(x;0;1)+1",
    "∫(;1;2)",
  ])
    assert.notEqual(calculate(s, "RAD").status, "supported");
});
test("Secondary displays preserve sign, rounding carry and finite precision", () => {
  assert.equal(formatResult(-2 / 3, "fraction", ""), "-2/3");
  assert.equal(formatResult(0.1 + 0.2, "fraction", ""), "3/10");
  assert.equal(formatResult(Math.PI, "fraction", "pi"), "pi");
  assert.equal(formatResult(-1.5, "dms", ""), "−1° 30′ 0″");
  assert.equal(formatResult(1.9999999999, "dms", ""), "2° 0′ 0″");
  assert.equal(formatResult(0.0000123, "eng", ""), "12.3×10^-6");
  assert.equal(functions.length, 22);
  assert.equal(numbers.length, 20);
});
