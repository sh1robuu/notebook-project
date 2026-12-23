import { test } from "node:test";
import assert from "node:assert/strict";
import { quickMath } from "../../src/modules/math/quickMath.ts";
import { readInk } from "../../src/modules/board/inkMath.ts";
test("Viết số, gõ chữ và nhập LaTeX", () => {
  for (const [input, expected] of [
    ["2x3", "6"],
    ["2 x 3 =", "6"],
    ["(2+3)X4", "20"],
    ["1,5×2+3:2", "4,5"],
    ["2\\times 3", "6"],
    ["2^{3}", "8"],
    ["\\frac{1}{2}+\\sqrt{9}", "3,5"],
    ["1.2/3", "0,4"],
  ])
    assert.equal(quickMath(input)?.display, expected, input);
  assert.equal(quickMath("2x3=")?.suffix, "6");
});
test("Không đoán một biểu thức chưa hoàn chỉnh hoặc chứa ẩn", () => {
  for (const s of [
    "2x",
    "x+3",
    "3=2",
    "1 2+3",
    "2 lần 3",
    "a=20+3",
    "1/0",
    "2+",
    "2x3=6",
    "3x4cm",
    "1".repeat(205),
    "2**3",
    "3,5,4",
    "-18",
  ])
    assert.equal(quickMath(s), null, s);
});
const paths = [
  [
    [0, 18],
    [10, 3],
    [34, 1],
    [48, 10],
    [46, 25],
    [6, 64],
    [48, 65],
  ],
  [
    [70, 16],
    [110, 53],
  ],
  [
    [110, 16],
    [71, 53],
  ],
  [
    [130, 7],
    [143, 1],
    [162, 0],
    [174, 9],
    [171, 17],
    [150, 30],
    [168, 33],
    [177, 41],
    [172, 57],
    [163, 64],
    [140, 64],
    [131, 55],
  ],
];
const ink = (s: number[][][], scale = 1) =>
  s.map((p) => p.map(([x, y]) => ({ x: 54 + x * scale, y: 66 + y * scale })));
test("Nét tách rời, đổi cỡ hình, dấu cộng, dấu nhân và dấu bằng", () => {
  for (const z of [0.4, 1, 3]) assert.equal(readInk(ink(paths, z)), "2×3");
  assert.equal(
    readInk(
      ink([
        ...paths,
        [
          [195, 26],
          [235, 26],
        ],
        [
          [195, 38],
          [235, 38],
        ],
      ]),
    ),
    "2×3=",
  );
  assert.equal(
    readInk(
      ink([
        paths[0],
        [
          [90, 9],
          [90, 60],
        ],
        [
          [69, 32],
          [113, 34],
        ],
        paths[3],
      ]),
    ),
    "2+3",
  );
  assert.equal(readInk(ink(paths.slice(0, 3))), null);
  assert.equal(
    readInk(
      ink([
        paths[0],
        [
          [91, 20],
          [83, 60],
        ],
        paths[3],
      ]),
    ),
    null,
  );
});

test("Hai cách viết dấu chia", () => {
  for (const s of [
    [],
    [
      [
        [70, 32],
        [110, 32],
      ],
    ],
  ])
    assert.equal(
      readInk(ink([paths[0], [[90, 14]], [[91, 52]], ...s, paths[3]])),
      "2÷3",
    );
});
