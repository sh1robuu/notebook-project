import * as T from "three";

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const ink = 0x26455f,
  red = 0xb63627,
  blue = 0x1756ad,
  teal = 0x00786e,
  violet = 0x7534ad;
export const sample = (n: number, at: (u: number) => T.Vector3) =>
  Array.from({ length: n + 1 }, (_, i) => at(i / n));

// Own resources per scene so the player can dispose them as a single tree.
export function drawing(root = new T.Group()) {
  function mesh(
    geometry: T.BufferGeometry,
    at: T.Vector3,
    color: number,
    opacity = 1,
    lit = false,
  ) {
    const props = {
      color,
      opacity,
      transparent: opacity < 1,
      depthWrite: opacity === 1,
    };
    const material = lit
      ? new T.MeshStandardMaterial({ ...props, roughness: 0.43 })
      : new T.MeshBasicMaterial(props);
    const obj = new T.Mesh(geometry, material);
    obj.position.copy(at);
    root.add(obj);
    return obj;
  }
  function sphere(at: T.Vector3, r: number, c: number) {
    return mesh(new T.SphereGeometry(r, 28, 18), at, c, 1, true);
  }
  function box(at: T.Vector3, size: T.Vector3, c: number, opacity = 1) {
    return mesh(
      new T.BoxGeometry(size.x, size.y, size.z),
      at,
      c,
      opacity,
      true,
    );
  }
  function rod(
    a: T.Vector3,
    b: T.Vector3,
    c: number,
    r = 0.025,
    cone = false,
    lit = false,
  ) {
    const d = b.clone().sub(a);
    if (d.lengthSq() < 1e-12) return;
    const obj = mesh(
      new T.CylinderGeometry(cone ? 0 : r, r, d.length(), 12),
      a.clone().lerp(b, 0.5),
      c,
      1,
      lit,
    );
    obj.quaternion.setFromUnitVectors(v(0, 1), d.normalize());
  }
  function dash(a: T.Vector3, b: T.Vector3, c: number, r = 0.017) {
    const n = Math.ceil(a.distanceTo(b) / 0.26);
    for (let i = 0; i < n; i++)
      rod(a.clone().lerp(b, i / n), a.clone().lerp(b, (i + 0.56) / n), c, r);
  }
  function arrow(
    a: T.Vector3,
    b: T.Vector3,
    c: number,
    r = 0.032,
    at = 1,
    dashed = false,
  ) {
    const end = a.clone().lerp(b, at);
    const base = a
      .clone()
      .lerp(
        b,
        Math.max(
          0.04,
          at - Math.min(0.32, r * 9) / Math.max(1e-6, a.distanceTo(b)),
        ),
      );
    if (dashed) dash(a, base, c, r);
    else rod(a, at === 1 ? base : b, c, r);
    rod(base, end, c, Math.min(r * 3.35, a.distanceTo(b) * 0.23), true);
  }
  function curve(
    points: T.Vector3[],
    c: number,
    r = 0.02,
    heads: number[] = [],
  ) {
    if (points.length < 2) return;
    const path = new T.CatmullRomCurve3(points);
    mesh(
      new T.TubeGeometry(
        path,
        Math.max(16, Math.min(points.length, 180)),
        r,
        7,
      ),
      v(),
      c,
    );
    for (const u of heads) {
      const tip = path.getPointAt(u);
      rod(
        tip.clone().addScaledVector(path.getTangentAt(u), -0.26),
        tip,
        c,
        0.092,
        true,
      );
    }
  }
  function label(text: string, at: T.Vector3, color = ink, h = 0.49) {
    if (typeof document === "undefined") return;
    // Only glyphs are rasterized. Labels always face the camera.
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const font = 'bold 50px "Google Sans", sans-serif';
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width) + 22;
    canvas.height = 72;
    ctx.font = font;
    ctx.textBaseline = "middle";
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#f9fcff";
    ctx.strokeText(text, 11, 37);
    ctx.fillStyle = "#" + color.toString(16).padStart(6, "0");
    ctx.fillText(text, 11, 37);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const obj = new T.Sprite(
      new T.SpriteMaterial({ map, depthWrite: false, depthTest: false }),
    );
    obj.name = text;
    obj.position.copy(at);
    obj.scale.set((h * canvas.width) / 72, h, 1);
    obj.renderOrder = 10;
    root.add(obj);
  }
  return {
    root,
    mesh,
    box,
    rod,
    sphere,
    arrow,
    dash,
    curve,
    label,
    update: () => {},
  };
}
