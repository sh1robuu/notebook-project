import { useEffect, useState } from "react";
import { createShapeId, toRichText } from "tldraw";
import type { BoardEngine } from "../modules/board/engine.ts";
import { canCreateShapes } from "../modules/board/capacity.ts";
import {
  watchArithmetic,
  type Suggestion,
} from "../modules/board/watchArithmetic.ts";
import { useQuickMath } from "./math/useQuickMath.ts";
import "./quick-math.css";
export function QuickMath({ engine }: { engine: BoardEngine }) {
  const enabled = useQuickMath();
  const [suggestion, set] = useState<Suggestion | null>(null);
  useEffect(() => {
    set(null);
    if (enabled) return watchArithmetic(engine, set);
  }, [engine, enabled]);
  const editor = engine.pages.editor;
  if (
    !suggestion ||
    !enabled ||
    suggestion.scope !== engine.scope() ||
    editor.getIsReadonly()
  )
    return null;
  const { math, ids } = suggestion;
  function insert() {
    if (editor.getIsReadonly() || engine.scope() !== suggestion?.scope) return;
    const boxes = ids.map((id) => editor.getShapePageBounds(id));
    if (boxes.some((b) => !b)) return;
    const x = Math.max(...boxes.map((b) => b!.maxX)) + 8,
      y = Math.min(...boxes.map((b) => b!.y)),
      bottom = Math.max(...boxes.map((b) => b!.maxY));
    const onRight =
      x + math.suffix.length * 18 < editor.getViewportPageBounds().maxX;
    if (
      engine.editing.command("Chèn kết quả", () => {
        const id = createShapeId();
        if (!canCreateShapes(editor, [id]))
          throw Error("Trang đã đủ số đối tượng.");
        editor.createShape({
          type: "text",
          id,
          x: onRight ? x : Math.min(...boxes.map((b) => b!.x)),
          y: onRight ? (y + bottom) / 2 - 18 : bottom + 6,
          props: {
            font: "sans",
            autoSize: true,
            richText: toRichText(math.suffix),
          },
        });
        if (!editor.getShape(id)) throw Error("Không thể chèn kết quả.");
      })
    )
      set(null);
  }
  return (
    <div
      className="quick-math"
      aria-label="Tính nhanh"
      role="group"
      onPointerDown={(e) => e.preventDefault()}
    >
      <output>
        {math.expression} = <strong>{math.display}</strong>
      </output>
      <button type="button" onClick={insert} aria-label="Chèn kết quả vào bảng">
        Chèn
      </button>
      <button type="button" onClick={() => set(null)} aria-label="Ẩn kết quả">
        ×
      </button>
    </div>
  );
}
