// Only flatten a rendered WebGL frame or one of our own trusted diagram components.
async function raster(node: SVGSVGElement | HTMLCanvasElement) {
  if (node instanceof HTMLCanvasElement) return node;
  const copy = node.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("width", "1440");
  copy.setAttribute(
    "height",
    String((1440 * node.viewBox.baseVal.height) / node.viewBox.baseVal.width),
  );
  const image = new Image();
  image.src =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(new XMLSerializer().serializeToString(copy));
  await image.decode();
  return image;
}
export async function capture(
  el: HTMLElement,
  title: string,
  caption: string,
  contrast: boolean,
) {
  const scene = el.querySelector<SVGSVGElement | HTMLCanvasElement>(
      "[data-scene]",
    ),
    plot = el.querySelector<SVGSVGElement>("[data-plot]");
  if (!scene || el.querySelector(".sc-stage [role=alert]"))
    throw Error("Không có hình hiển thị để chèn.");
  const page = document.createElement("canvas");
  page.width = 1440;
  page.height = 960 + (plot ? 423 : 0);
  const c = page.getContext("2d")!;
  c.fillStyle = "#fff";
  c.fillRect(0, 0, page.width, page.height);
  c.fillStyle = "#102f40";
  c.font = "bold 32px Google Sans, sans-serif";
  c.fillText(title, 36, 48, 1360);
  c.save();
  if (contrast) c.filter = "contrast(1.55) saturate(1.2)";
  c.drawImage(await raster(scene), 0, 70, 1440, 810);
  c.restore();
  if (plot) c.drawImage(await raster(plot), 0, 880, 1440, 423);
  c.fillStyle = "#125f57";
  c.font = "26px Google Sans, sans-serif";
  c.fillText(caption, 36, page.height - 31, 1360);
  const blob = await new Promise<Blob | null>((resolve) =>
    page.toBlob(resolve),
  );
  if (!blob) throw Error("Không thể tạo hình.");
  return new File([blob], title + ".png", { type: "image/png" });
}
