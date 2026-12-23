import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeArchive, encodeArchive } from "../../src/modules/workspace/archive-core.ts";
import { blankDrawing, makeLesson, validateLesson } from "../../src/modules/workspace/model.ts";
import { parseExpression } from "../../src/modules/math/expression.ts";
import { samplePlot } from "../../src/modules/math/plot.ts";
import { analyzeVariation } from "../../src/modules/math/variation.ts";
import { validateMathFigure } from "../../src/modules/math/descriptor.ts";

const expression = parseExpression("y = 2e6 * x");
if(expression.status !== "supported") throw new Error("Expression fixture failed");
const plot = samplePlot(expression.value, { xMin: -2, xMax: 2, yMin: -4_000_000, yMax: 4_000_000 }, {width:640,height:420});
if(plot.status !== "supported") throw new Error("Plot fixture failed");

const graph = {
  kind: "graph",
  schemaVersion: 1,
  expression: expression.value,
  viewport: { xMin: -2, xMax: 2, yMin: -4_000_000, yMax: 4_000_000 },
  sampleSize: { width: 640, height: 420 },
  data: plot.value,
  style: {
    stroke: "#1759b5",
    strokeWidth: 2,
    background: "white",
    grid: true,
    axes: true,
    tickDensity: "normal",
  },
};

function withGraph(figure: unknown = graph) {
  const lesson = makeLesson(blankDrawing());
  const shape = {
    id: "shape:test-graph",
    typeName: "shape",
    type: "math-figure",
    parentId: lesson.pageId,
    index: "a1",
    x: 12,
    y: 30,
    rotation: 0,
    opacity: 1,
    isLocked: false,
    props: { w: 640, h: 420, figure },
    meta: {},
  };
  const snapshot = { ...lesson.document, store: { ...lesson.document.store, [shape.id]: shape } };
  return { ...lesson, document: snapshot as typeof lesson.document };
}

test("an editable graph retains the source, sampling viewport and output through the lesson archive", async () => {
  const reopened = await decodeArchive(await encodeArchive(withGraph()));
  const shape = reopened.document.store["shape:test-graph" as keyof typeof reopened.document.store];
  assert.ok(shape?.typeName === "shape");
  assert.equal(shape.parentId, reopened.pageId);
  assert.deepEqual(shape.props, { w: 640, h: 420, figure: graph });
  assert.equal(reopened.scratchpad.document.store[shape.id], undefined);
});

test("math figure restore rejects hostile AST, unsafe colors and unsupported descriptor versions", () => {
  assert.doesNotThrow(() => validateLesson(withGraph()));
  for (const figure of [
    { ...graph, schemaVersion: 2 },
    { ...graph, expression: { ...graph.expression, ast: { kind: "call", name: "fetch", args: [] } } },
    { ...graph, style: { ...graph.style, stroke: "url(https://example.com/remote.svg)" } },
    { ...graph, data: { ...graph.data, segments: [[{ x: 0, y: Infinity }, { x: 1, y: 2 }]] } },
    { ...graph, viewport: { ...graph.viewport, xMin: 0, xMax: Number.MIN_VALUE }, data: { ...graph.data, segments: [] } },
  ]) assert.throws(() => validateLesson(withGraph(figure)), /Dữ liệu bảng vẽ không đúng cấu trúc\./);
});

test("plots returned by the engine fit the native shape contract", () => {
  const viewport = { xMin: -5, xMax: 5, yMin: -5, yMax: 10 };
  for (const source of ["x^2", "1/x", "(x^2 - 1)/(x - 1)", "sqrt(x)", "ln(x)", "tan(x)", "2^x", "root(x;3)"]) {
    const parsed = parseExpression(source);
    assert.equal(parsed.status, "supported", source);
    if (parsed.status !== "supported") throw new Error(parsed.message);
    const sampled = samplePlot(parsed.value, viewport, graph.sampleSize);
    assert.equal(sampled.status, "supported", source);
    if (sampled.status !== "supported") throw new Error(sampled.message);
    const figure = { ...graph, expression: parsed.value, data: sampled.value, viewport };
    assert.equal(validateMathFigure(figure), figure, source);
    assert.doesNotThrow(() => validateLesson(withGraph(figure)), source);
  }
});

test("a table round trip retains exact derivative signs, critical values and branch limits", async () => {
  for (const source of ["x^3 - 3x", "1/x", "ln(x)", "x^3", "(x^2 - 1)/(x - 1)", "sqrt(x)", "abs(2x - 6)"]) {
    const parsed = parseExpression(source), analyzed = analyzeVariation(source);
    assert.equal(parsed.status, "supported", source);
    assert.equal(analyzed.status, "supported", source);
    if (parsed.status !== "supported" || analyzed.status !== "supported") throw new Error(source);
    const figure = { schemaVersion: 1, kind: "variation", expression: parsed.value, data: analyzed.value, style: graph.style };
    const lesson = await decodeArchive(await encodeArchive(withGraph(figure)));
    const shape = lesson.document.store["shape:test-graph" as keyof typeof lesson.document.store];
    assert.ok(shape?.typeName === "shape");
    assert.deepEqual(shape.props, { w: 640, h: 420, figure }, source);
  }
});

test('Mở lại đồ thị có hệ số âm và từ chối giá trị không khớp',async()=>{
 const template='ax^2 + bx + c'; const values={a:-1.4,b:0,c:0};
 const expression=parseExpression('(-1.4)x^2 + (0)x + (0)');assert.equal(expression.status,'supported');
 const viewport={xMin:-5,xMax:5,yMin:-5,yMax:10};
 const sampleSize={width:640,height:400};const plot=samplePlot(expression.value,viewport,sampleSize);assert.equal(plot.status,'supported');
 const item={...graph,expression:expression.value,viewport,sampleSize,data:plot.value,parameters:{template,values}};
 validateMathFigure(item);await decodeArchive(await encodeArchive(withGraph(item)));
 assert.throws(()=>validateMathFigure({...item,parameters:{template,values:{...values,a:2}}}));
});
