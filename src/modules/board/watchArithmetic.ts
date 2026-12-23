import {
  getPointsFromDrawSegments,
  renderPlaintextFromRichText,
  type TLShapeId,
} from "tldraw";
import type { BoardEngine } from "./engine.ts";
import { quickMath } from "../math/quickMath.ts";
import { readInk } from "./inkMath.ts";
export type Suggestion = {
  ids: TLShapeId[];
  scope: string;
  math: NonNullable<ReturnType<typeof quickMath>>;
};
export function watchArithmetic(
  engine: BoardEngine,
  show: (result: Suggestion | null) => void,
) {
  const editor = engine.pages.editor;
  let scope = engine.scope(),
    strokes: TLShapeId[] = [],
    timer: number | undefined,
    last = 0;
  const clear = () => {
    window.clearTimeout(timer);
    show(null);
  };
  const stop = editor.store.listen(
    ({ changes }) => {
      const added = Object.values(changes.added),
        updated = Object.values(changes.updated).map((x) => x[1]);
      const changed = [...added, ...updated];
      if (
        changed.some(
          (s) =>
            s.typeName === "instance" &&
            s.currentPageId !== undefined &&
            engine.scope() !== scope,
        )
      ) {
        clear();
        strokes = [];
        return;
      }
      const shapes = changed.filter((s) => s.typeName === "shape");
      if (
        !shapes.length &&
        !Object.values(changes.removed).some((s) => s.typeName === "shape")
      )
        return;
      clear();
      if (engine.scope() !== scope) {
        scope = engine.scope();
        strokes = [];
      }
      if (editor.getIsReadonly() || shapes.length !== 1) {
        strokes = [];
        return;
      }
      const shape = shapes[0];
      if (
        shape.parentId !== editor.getCurrentPageId() ||
        shape.rotation ||
        shape.isLocked
      )
        return;
      if (shape.type === "text" || shape.type === "equation") {
        strokes = [];
        timer = window.setTimeout(() => {
          if (
            editor.getShape(shape.id) !== shape ||
            engine.scope() !== scope ||
            editor.getIsReadonly()
          )
            return;
          const math = quickMath(
            shape.type === "text"
              ? renderPlaintextFromRichText(editor, shape.props.richText)
              : shape.props.source,
          );
          if (math) show({ math, scope, ids: [shape.id] });
        }, 200);
        return;
      }
      if (shape.type !== "draw") {
        strokes = [];
        return;
      }
      if (!shape.props.isComplete) return;
      const now = Date.now();
      if (now - last > 12000) strokes = [];
      last = now;
      if (!strokes.includes(shape.id)) strokes.push(shape.id);
      strokes = strokes.slice(-32);
      if (strokes.length < 3) return;
      timer = window.setTimeout(() => {
        if (editor.getIsReadonly() || engine.scope() !== scope) return;
        const paths = [];
        for (let i = strokes.length - 1; i >= 0; i--) {
          const s = editor.getShape(strokes[i]);
          if (
            !s ||
            s.type !== "draw" ||
            !s.props.isComplete ||
            s.rotation ||
            s.parentId !== editor.getCurrentPageId()
          )
            break;
          const box = editor.getShapePageBounds(s),
            anchor = editor.getShapePageBounds(shape);
          if (!box || !anchor) break;
          const height = Math.max(box.height, anchor.height);
          if (
            box.maxY < anchor.y - height * 0.3 ||
            box.y > anchor.maxY + height * 0.3 ||
            box.x > anchor.maxX + height
          )
            break;
          const transform = editor.getShapePageTransform(s);
          paths.unshift(
            getPointsFromDrawSegments(s.props.segments).map((p) =>
              transform.applyToPoint({
                x: p.x * s.props.scaleX,
                y: p.y * s.props.scaleY,
              }),
            ),
          );
        }
        const source = readInk(paths),
          math = source && quickMath(source);
        if (math) show({ math, scope, ids: strokes.slice(-paths.length) });
      }, 420);
    },
    { source: "user" },
  );
  return () => {
    stop();
    window.clearTimeout(timer);
  };
}
