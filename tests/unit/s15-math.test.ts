import test from "node:test";
import assert from "node:assert/strict";
import { definiteIntegral } from "../../src/modules/math/definiteIntegral.ts";

test("Tích phân không nhận nhầm các lần lấy mẫu trùng pha là hội tụ", () => {
  for (const [formula, target] of [
    ["cos(128*pi*x)^2;0;1", 0.5],
    ["sin(2112*pi*x)^2;0;1", 0.5],
    ["sin(64*pi*x)^2;0;1", 0.5],
    ["cos(256*pi*x);1;0", 0],
    ["x^2;3;0", -9],
    ["cos(x);0;pi/2", 1],
  ] as const) {
    const got = definiteIntegral("∫(" + formula + ")", "RAD");
    assert.equal(got.status, "supported", JSON.stringify(got));
    assert.ok(Math.abs(got.value - target) < 1e-9, formula + " → " + got.value);
  }
});

test("Từ chối tích phân qua điểm không xác định hoặc ngoài miền", () => {
  for (const f of ["1/x;-1;1", "sqrt(x);-1;1", "1/(x-1/3);0;1"])
    assert.notEqual(
      definiteIntegral("∫(" + f + ")", "RAD").status,
      "supported",
      f,
    );
});

import { bindParameters } from "../../src/modules/math/parameters.ts";
import {
  parseExpression,
  evaluateExpression,
} from "../../src/modules/math/expression.ts";

test("Tham số giữ nguyên tên hàm và hệ số âm", () => {
  const value = bindParameters("ax^2+bx+c+abs(x)+atan(x)+exp(x)+cos(x)", {
    a: -2,
    b: 0,
    c: 1,
  });
  assert.equal(value.source, "(-2)x^2+(0)x+(1)+abs(x)+atan(x)+exp(x)+cos(x)");
  const expr = parseExpression(value.source);
  assert.equal(expr.status, "supported");
  const y = evaluateExpression(expr.value, 0);
  assert.equal(y.status, "supported");
  assert.equal(y.value, 3);
  assert.deepEqual(bindParameters("1e-3x+asin(x)+tan(x)", {}).values, {});
  assert.deepEqual(bindParameters("a(x-b)^2", { c: 3 }).values, { a: 1, b: 0 });
  assert.equal(bindParameters("cabinet+x", {}).source, "cabinet+x");
});
