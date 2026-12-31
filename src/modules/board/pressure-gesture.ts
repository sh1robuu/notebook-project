import { createShapeId } from "tldraw";
import type { Editor, TLShapeId } from "tldraw";
import { devicePreferences } from "../workspace/preferences.ts";
import { PenStroke } from "./pressure-geometry.ts";

export function pressureGesture(editor: Editor, event: PointerEvent) {
  if (
    event.pointerType !== "pen" ||
    event.button !== 0 ||
    event.buttons !== 1 ||
    event.shiftKey ||
    !devicePreferences.getSnapshot().value.pressureShapes
  )
    return;
  const stroke = new PenStroke(
    devicePreferences.getSnapshot().value.pressureThreshold,
  );
  const ids: TLShapeId[] = [];
  const stop = editor.sideEffects.registerAfterCreateHandler(
    "shape",
    (shape, source) => {
      if (source === "user" && shape.type === "draw") ids.push(shape.id);
    },
  );
  function sample(e: PointerEvent) {
    if (e.pointerId !== event.pointerId || e.pointerType !== "pen") return;
    for (const p of [...(e.getCoalescedEvents?.() ?? []), e])
      stroke.add({ x: p.clientX, y: p.clientY }, p.pressure);
  }
  sample(event);
  return {
    sample,
    stop,
    convert(pointerId: number) {
      stop();
      if (
        event.pointerId !== pointerId ||
        ids.length !== 1 ||
        editor.getIsReadonly() ||
        editor.getCurrentToolId() !== "draw"
      )
        return;
      const ink = editor.getShape(ids[0]);
      if (
        ink?.type !== "draw" ||
        ink.parentId !== editor.getCurrentPageId() ||
        !ink.props.isComplete ||
        ink.props.segments.length !== 1 ||
        ink.isLocked
      )
        return;
      const fit = stroke.recognize();
      if (!fit) return;
      const id = createShapeId(),
        zoom = editor.getZoomLevel();
      const origin = editor.screenToPage(
        fit.kind === "line" ? fit.start : { x: fit.x, y: fit.y },
      );
      const { color, size, scale } = ink.props;
      const common = {
        id,
        parentId: ink.parentId,
        x: origin.x,
        y: origin.y,
        index: ink.index,
        meta: ink.meta,
        opacity: ink.opacity,
      };
      const style = { color, size, scale, dash: "solid" as const };
      // A separate history step permits exact recovery of the original pressure data.
      const mark = editor.markHistoryStoppingPoint("pressure shape");
      try {
        editor.run(() => {
          editor.deleteShapes([ink.id]);
          if (fit.kind === "line")
            editor.createShape({
              ...common,
              type: "line",
              props: {
                ...style,
                spline: "line",
                points: {
                  a1: { id: "a1", index: "a1" as never, x: 0, y: 0 },
                  a2: {
                    id: "a2",
                    index: "a2" as never,
                    x: (fit.end.x - fit.start.x) / zoom,
                    y: (fit.end.y - fit.start.y) / zoom,
                  },
                },
              },
            });
          else
            editor.createShape({
              ...common,
              type: "geo",
              rotation: fit.rotation,
              props: {
                ...style,
                fill: "none",
                geo: fit.kind,
                w: fit.w / zoom,
                h: fit.h / zoom,
              },
            });
        });
        if (!editor.getShape(id)) editor.bailToMark(mark);
      } catch {
        editor.bailToMark(mark);
      }
    },
  };
}
