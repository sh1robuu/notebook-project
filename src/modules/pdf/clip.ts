import { createShapeId, type TLImageAsset } from "tldraw";
import type { BoardEngine } from "../board/engine.ts";
import { canCreateShapes } from "../board/capacity.ts";
import { checkAssetBudget } from "../media/asset-budget.ts";
import { prepareImage } from "../media/images.ts";
import { MAX_IMAGE_BYTES } from "../media/image-format.ts";

export type Crop = { left: number; top: number; right: number; bottom: number };
export const fullPage: Crop = { left: 0, top: 0, right: 1, bottom: 1 };

// Round shared edges once so the split neither repeats nor drops a scanline.
export function strips(image: ImageBitmap, crop: Crop, split: number) {
  const x = Math.round(crop.left * image.width),
    y = Math.round(crop.top * image.height),
    w = Math.round(crop.right * image.width) - x,
    h = Math.round(crop.bottom * image.height) - y,
    cut = Math.round((h * split) / 100);
  if (w < 2 || h < 2) throw new Error("Hãy chọn vùng cắt lớn hơn.");
  return [
    { x, y, w, h: cut },
    { x, y: y + cut, w, h: h - cut },
  ].filter((rect) => rect.h > 0);
}
async function encode(
  image: ImageBitmap,
  rect: ReturnType<typeof strips>[number],
  name: string,
) {
  const { x, y, w, h } = rect,
    canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  try {
    canvas.getContext("2d")!.drawImage(image, x, y, w, h, 0, 0, w, h);
    function blob(type: string) {
      return new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) =>
            b
              ? resolve(b)
              : reject(new Error("Không tạo được ảnh từ vùng cắt.")),
          type,
          0.95,
        ),
      );
    }
    let data = await blob("image/png");
    if (data.size > MAX_IMAGE_BYTES) data = await blob("image/jpeg");
    return await prepareImage(
      new File([data], name + (data.type === "image/png" ? ".png" : ".jpg"), {
        type: data.type,
      }),
    );
  } finally {
    canvas.width = canvas.height = 0;
  }
}
export async function insertClip(
  engine: BoardEngine,
  image: ImageBitmap,
  crop: Crop,
  split: number,
  gap: number,
  name: string,
  signal: AbortSignal,
) {
  const { session, editing } = engine,
    editor = engine.pages.editor,
    pageId = editor.getCurrentPageId(),
    scope = session.scope(),
    assets: TLImageAsset[] = [];
  for (const rect of strips(image, crop, gap ? split : 100)) {
    signal.throwIfAborted();
    assets.push(await encode(image, rect, name + " · " + (assets.length + 1)));
  }
  signal.throwIfAborted();
  if (
    session.scope() !== scope ||
    session.engines.get(session.state.active) !== engine ||
    editor.getCurrentPageId() !== pageId ||
    session.state.presentation ||
    session.workspace.readOnly
  )
    throw new Error("Bảng đã thay đổi. Hãy chọn lại trang cần chèn.");
  checkAssetBudget(editor, assets);
  const ids = assets.map(() => createShapeId());
  if (!canCreateShapes(editor, ids))
    throw new Error("Trang đã đủ số đối tượng.");
  const box = editor.getViewportPageBounds(),
    w = assets[0].props.w,
    h = assets.reduce((total, a) => total + a.props.h, 0),
    space = (w * gap) / 100,
    scale = Math.min((box.w * 0.84) / w, (box.h * 0.84) / (h + space), 760 / w),
    x = box.center.x - (w * scale) / 2;
  let y = box.center.y - ((h + space) * scale) / 2;
  if (engine.surface === "main") session.setReading(false);
  const success = editing.command("insert PDF clip", () => {
    editor.selectNone();
    assets.forEach((asset, i) => {
      if (!editor.getAsset(asset.id)) editor.createAssets([asset]);
      const id = ids[i];
      editor.createShape({
        id,
        parentId: pageId,
        type: "image",
        x,
        y,
        opacity: 1,
        props: {
          assetId: asset.id,
          w: w * scale,
          h: asset.props.h * scale,
          playing: false,
          altText: asset.props.name,
        },
      });
      if (!editor.getShape(id)) throw new Error("Không thể chèn ảnh vào bảng.");
      y += (asset.props.h + space) * scale;
    });
  });
  if (!success)
    throw new Error(editing.state.message || "Không thể sửa bảng này.");
  engine.setTool("draw");
  session.notify(
    "Đã chèn ảnh PDF. Dùng bút để ghi chú hoặc công cụ Chọn để di chuyển ảnh.",
  );
}
