// A neutral map leaves the centre still. Only the rounded rim bends the live
// backdrop. These small, shared textures never sample a notebook or a PDF.
function rimMap(width: number, height: number, radius: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return;
  const map = context.createImageData(width, height);
  const edge = Math.min(10, radius * 0.62);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const u = x + 0.5 - width / 2;
      const v = y + 0.5 - height / 2;
      const dx = Math.max(0, Math.abs(u) + radius - width / 2);
      const dy = Math.max(0, Math.abs(v) + radius - height / 2);
      const length = Math.sqrt(dx * dx + dy * dy);
      const t = Math.max(0, Math.min(1, (radius - length) / edge));
      const shift = length ? (127 * (1 - t) ** 2) / length : 0;
      map.data[i] = 128 - Math.sign(u) * dx * shift;
      map.data[i + 1] = 128 - Math.sign(v) * dy * shift;
      map.data[i + 3] = 255;
    }
  }
  context.putImageData(map, 0, 0);
  // Browsers with canvas readback disabled keep the CSS glass fallback.
  try {
    return canvas.toDataURL();
  } catch {
    return;
  }
}

export function installGlass() {
  if (
    !CSS.supports("backdrop-filter", "url(#lens) blur(1px)") ||
    !("SVGFEDisplacementMapElement" in window)
  )
    return;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.style.cssText =
    "position:absolute; width:0; height:0; pointer-events:none";
  svg.setAttribute("aria-hidden", "true");
  for (const [name, w, h, r] of [
    ["wide", 720, 48, 24],
    ["pill", 248, 44, 22],
    ["tall", 52, 456, 19],
    ["panel", 200, 218, 14],
  ] as const) {
    const map = rimMap(w, h, r);
    if (!map) return;
    const id = `nb-lens-${name}`;
    svg.insertAdjacentHTML(
      "beforeend",
      `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feImage href="${map}" preserveAspectRatio="none" result="rim"/>
      <feDisplacementMap in="SourceGraphic" in2="rim" scale="22" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`,
    );
  }
  document.body.append(svg);
  document.documentElement.classList.add("has-lenses");
}
