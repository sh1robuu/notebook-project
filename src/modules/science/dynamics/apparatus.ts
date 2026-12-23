import * as T from "three";
export const steel = 0x506781,
  ink = 0x213752,
  amber = 0xff9b32,
  teal = 0x078e91,
  red = 0xd74956,
  blue = 0x3561cb,
  pale = 0xb6cddd;
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function mesh(
  g: T.Object3D,
  geo: T.BufferGeometry,
  c: number,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color: c,
      roughness: 0.42,
      metalness: c === steel ? 0.38 : 0.08,
    }),
  );
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
export function box(
  g: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  return mesh(g, new T.BoxGeometry(w, h, d), c, x, y, z);
}
export function ball(g: T.Object3D, c: number, r: number, x = 0, y = 0, z = 0) {
  return mesh(g, new T.SphereGeometry(r, 32, 20), c, x, y, z);
}
export function rod(
  g: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
) {
  return mesh(g, new T.CylinderGeometry(r, r, h, 40), c, x, y, z);
}
export function ruler(
  g: T.Object3D,
  w: number,
  n: number,
  y: number,
  z: number,
) {
  box(g, steel, 0, y - 0.14, 0, w, 0.28, z * 2);
  box(g, pale, 0, y - 0.14, z, w, 0.22, 0.02);
  const marks = new T.InstancedMesh(
    new T.BoxGeometry(0.025, 1, 0.02),
    new T.MeshBasicMaterial({ color: ink }),
    n + 1,
  );
  g.add(marks);
  for (let i = 0; i <= n; i++) {
    const h = i % 5 === 0 ? 0.19 : 0.09;
    marks.setMatrixAt(
      i,
      new T.Matrix4()
        .makeScale(1, h, 1)
        .setPosition(w * (i / n - 0.5), y - 0.03 - h / 2, z + 0.02),
    );
  }
}
export function vector(parent: T.Object3D, c: number, x = 0, y = 0, z = 0.45) {
  const g = group(parent, x, y, z),
    tail = rod(g, c, 0, 0, 0, 0.042, 1),
    tip = mesh(g, new T.ConeGeometry(0.135, 1, 20), c);
  return (dx: number, dy: number) => {
    const l = Math.hypot(dx, dy),
      head = Math.min(0.34, l * 0.4);
    g.visible = l > 1e-6;
    g.rotation.z = Math.atan2(-dx, dy);
    tail.scale.y = l - head;
    tail.position.y = (l - head) / 2;
    tip.scale.y = head;
    tip.position.y = l - head / 2;
  };
}
export function tube(
  g: T.Object3D,
  c: number,
  r: number,
  n: number,
  pos: (u: number) => T.Vector3,
) {
  return mesh(
    g,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(
        Array.from({ length: n + 1 }, (_, i) => pos(i / n)),
      ),
      n,
      r,
      8,
    ),
    c,
  );
}
