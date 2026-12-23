import type { Editor, TLShapeId, TLPageId } from "tldraw";
import type { PageController } from "./pages.ts";
import { validatePaper, type Paper } from "../workspace/lesson-view.ts";
import { MAX_WORLD_COORDINATE } from "../workspace/contracts.ts";

type Item = { id: TLShapeId; top: number; bottom: number; locked: boolean };
type Layout = { items: Item[]; links: [TLShapeId, TLShapeId][] };
export type GapPlan = { error: string } | { move: TLShapeId[]; paper: Paper };

/** Collect bounds in page coordinates once per document revision, including rotated groups. */
export function gapLayout(editor: Editor): Layout {
  const items: Item[] = [];
  const roots = new Map<TLShapeId, TLShapeId>();
  for (const id of editor.getSortedChildIdsForParent(
    editor.getCurrentPageId(),
  )) {
    let locked = false,
      top = Infinity,
      bottom = -Infinity;
    for (const child of editor.getShapeAndDescendantIds([id])) {
      roots.set(child, id);
      const box = editor.getShapePageBounds(child);
      top = Math.min(top, box?.minY ?? NaN);
      bottom = Math.max(bottom, box?.maxY ?? NaN);
      if (editor.getShape(child)?.isLocked) locked = true;
    }
    items.push({ id, top, bottom, locked });
  }
  const links: Layout["links"] = [];
  for (const [id, root] of roots) {
    for (const binding of editor.getBindingsInvolvingShape(id)) {
      if (binding.fromId !== id) continue;
      const target = roots.get(binding.toId);
      if (target && target !== root) links.push([root, target]);
    }
  }
  return { items, links };
}

export function planGap(
  paper: Paper,
  layout: Layout,
  cut: number,
  height: number,
): GapPlan {
  if (paper.kind !== "blank")
    return { error: "Trang nhập từ tài liệu giữ nguyên định dạng gốc." };
  if (!Number.isFinite(cut) || cut < 0 || cut > paper.height)
    return { error: "Chọn vị trí trong trang." };
  if (!Number.isSafeInteger(height) || height < 1)
    return { error: "Nhập chiều cao nguyên dương." };
  if (paper.height + height > 100_000)
    return {
      error: "Chiều cao trang sau khi chèn không được vượt quá 100.000 px.",
    };
  const move = new Set<TLShapeId>();
  for (const item of layout.items) {
    if (
      !Number.isFinite(item.top) ||
      !Number.isFinite(item.bottom) ||
      item.bottom + height > MAX_WORLD_COORDINATE
    )
      return { error: "Nội dung vượt giới hạn bảng." };
    if (item.top < cut) {
      if (item.bottom > cut)
        return {
          error:
            "Đường chèn đi qua nội dung. Hãy chọn giữa hai dòng hoặc hai hình.",
        };
      continue;
    }
    if (item.locked)
      return {
        error:
          "Có đối tượng bị khóa bên dưới. Hãy mở khóa hoặc chọn vị trí thấp hơn.",
      };
    move.add(item.id);
  }
  if (layout.links.some(([a, b]) => move.has(a) !== move.has(b)))
    return { error: "Chọn vị trí giữ các đối tượng liên kết ở cùng một phía." };
  return {
    move: [...move],
    paper: validatePaper({ ...paper, height: paper.height + height }),
  };
}

export function insertGap(
  pages: PageController,
  pageId: TLPageId,
  cut: number,
  height: number,
): string | undefined {
  const { editor, engine } = pages;
  if (!pages.writable || editor.getCurrentPageId() !== pageId)
    return "Không thể chỉnh sửa trang này.";
  engine.session.activate("main");
  engine.cancel();
  const page = editor.getCurrentPage();
  const plan = planGap(
    validatePaper(page.meta.paper),
    gapLayout(editor),
    cut,
    height,
  );
  if ("error" in plan) return plan.error;
  const changes = plan.move.map((id) => {
    const { type, y } = editor.getShape(id)!;
    return { id, type, y: y + height };
  });
  if (changes.some((change) => Math.abs(change.y) > MAX_WORLD_COORDINATE))
    return "Nội dung vượt giới hạn bảng.";
  editor.markHistoryStoppingPoint("Chèn khoảng trống");
  editor.run(() => {
    editor.updateShapes(changes);
    editor.updatePage({
      id: page.id,
      meta: { ...page.meta, paper: plan.paper },
    });
  });
}
