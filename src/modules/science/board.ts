import { createShapeId } from "tldraw";
import type { TLShapeId, JsonObject } from "tldraw";
import type { BoardEngine } from "../board/engine.ts";
import { prepareImage } from "../media/images.ts";
import { checkAssetBudget } from "../media/asset-budget.ts";
import { canCreateShapes } from "../board/capacity.ts";
import type { Checkpoint } from "./checkpoint.ts";
import { checkpoint } from "./checkpoint.ts";
export async function insertScience(
  engine: BoardEngine,
  scope: string,
  title: string,
  file: File,
  state?: Checkpoint,
  target?: TLShapeId,
) {
  const ed = engine.pages.editor,
    asset = await prepareImage(file),
    id = target ?? createShapeId(),
    old = ed.getShape(id);
  if (
    scope !== engine.scope() ||
    ed.getIsReadonly() ||
    engine.session.state.active !== engine.surface ||
    (target &&
      (!old ||
        old.type !== "image" ||
        old.isLocked ||
        !old.meta.science ||
        ed.getAncestorPageId(old) !== ed.getCurrentPageId()))
  )
    throw Error("Trang hoặc đối tượng đã thay đổi. Hãy mở lại.");
  if (state && !checkpoint(state)) throw Error("Không thể lưu thiết lập này.");
  checkAssetBudget(ed, [asset]);
  if (!target && !canCreateShapes(ed, [id]))
    throw Error("Trang đã hết chỗ cho đối tượng mới.");
  // A rotation or dock change can precede the next editor resize notification.
  if (!target) ed.updateViewportScreenBounds(ed.getContainer());
  const box = ed.getViewportPageBounds(),
    w = Math.min(640, box.w * 0.78, box.h * 1.2),
    h = (w * asset.props.h) / asset.props.w;
  const ok = engine.editing.command("science checkpoint", () => {
    if (!ed.getAsset(asset.id)) ed.createAssets([asset]);
    const props = { assetId: asset.id, playing: false, altText: title },
      meta: JsonObject = state
        ? { science: state as unknown as JsonObject }
        : {};
    if (target) ed.updateShape({ type: "image", id, props, meta });
    else
      ed.createShape({
        type: "image",
        id,
        x: box.center.x - w / 2,
        y: box.center.y - h / 2,
        props: { ...props, w, h },
        meta,
      });
    const saved = ed.getShape(id);
    if (saved?.type !== "image" || saved.props.assetId !== asset.id)
      throw Error("Không thể chèn hình.");
    ed.setCurrentTool("select");
    ed.select(id);
  });
  if (!ok) throw Error("Không thể lưu hình vào trang này.");
}
