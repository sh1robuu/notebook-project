import { useLayoutEffect, useRef, useState } from "react";
import {
  WebGLRenderer,
  Scene,
  OrthographicCamera,
  HemisphereLight,
  DirectionalLight,
  Texture,
  Color,
} from "three";
import type { Material, Mesh } from "three";
import type { Model, Values, View } from "../../modules/science/types.ts";
import { home } from "../../modules/science/types.ts";
const clamp = (v: number, l: number, h: number) => Math.max(l, Math.min(v, h));
export default function Stage({
  model,
  p,
  time,
  view,
  setView,
}: {
  model: Model;
  p: Values;
  time: number;
  view: View;
  setView: (v: View) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    renderer = useRef<WebGLRenderer | null>(null),
    draw = useRef<(t: number, v: View) => void>(() => {}),
    [failure, fail] = useState(false),
    [orbit, rotate] = useState(false),
    drag = useRef(new Map<number, { x: number; y: number }>());
  useLayoutEffect(() => {
    const el = canvas.current!;
    let gl: WebGLRenderer;
    try {
      gl = new WebGLRenderer({
        canvas: el,
        antialias: true,
        preserveDrawingBuffer: true,
      });
      gl.setSize(1280, 720, false);
      renderer.current = gl;
    } catch {
      fail(true);
      return;
    }
    const lost = (e: Event) => {
      e.preventDefault();
      fail(true);
    };
    const restored = () => fail(false);
    el.addEventListener("webglcontextrestored", restored);
    el.addEventListener("webglcontextlost", lost);
    return () => {
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", restored);
      gl.dispose();
      renderer.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    if (!renderer.current) return;
    const world = new Scene(),
      camera = new OrthographicCamera(-8, 8, 4.5, -4.5, 0.01, 150),
      light = new DirectionalLight(0xfff9ef, 2.1);
    light.position.set(6, 10, 12);
    const { root, update } = model.scene(p);
    world.add(root, new HemisphereLight(0xffffff, 0xd8e4f0, 1.75), light);
    world.background = new Color(0xf4f8fb);
    draw.current = (t, v) => {
      const y = (v.yaw * Math.PI) / 180,
        a = (v.pitch * Math.PI) / 180;
      camera.position.set(
        40 * Math.cos(a) * Math.sin(y),
        40 * Math.sin(a),
        40 * Math.cos(a) * Math.cos(y),
      );
      camera.lookAt(0, 0, 0);
      camera.zoom = v.zoom;
      camera.updateProjectionMatrix();
      camera.translateX(-v.x);
      camera.translateY(v.y);
      update(t);
      renderer.current?.render(world, camera);
    };
    return () => {
      draw.current = () => {};
      const materials = new Set<Material>();
      root.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        if (m.material)
          for (const mat of Array.isArray(m.material)
            ? m.material
            : [m.material])
            materials.add(mat);
      });
      materials.forEach((m) => {
        for (const v of Object.values(m)) if (v instanceof Texture) v.dispose();
        m.dispose();
      });
      world.clear();
      renderer.current?.renderLists.dispose();
    };
  }, [model, p]);
  useLayoutEffect(() => {
    if (!failure) draw.current(time, view);
  }, [model, p, time, view, failure]);
  const change = (d: Partial<View>) => {
    const v = { ...view, ...d };
    setView({
      ...v,
      zoom: clamp(v.zoom, 0.5, 3),
      yaw: v.yaw % 360,
      pitch: clamp(v.pitch, -85, 85),
      x: clamp(v.x, -8, 8),
      y: clamp(v.y, -4.5, 4.5),
    });
  };
  const move = (x: number, y: number, spin: boolean) =>
    change(
      spin
        ? { yaw: view.yaw - x * 12, pitch: view.pitch + y * 12 }
        : { x: view.x + x / view.zoom, y: view.y + y / view.zoom },
    );
  const zoom = (factor: number) => change({ zoom: view.zoom * factor });
  return (
    <div className="sc-stage">
      <canvas
        aria-label={
          model.title + " · Kéo để di chuyển, Shift và phím mũi tên để xoay"
        }
        data-scene
        tabIndex={0}
        ref={canvas}
        style={{
          filter: view.contrast ? "contrast(1.55) saturate(1.2)" : "none",
        }}
        onWheel={(e) => {
          e.stopPropagation();
          zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12);
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }}
        onLostPointerCapture={(e) => drag.current.delete(e.pointerId)}
        onPointerMove={(e) => {
          const prev = drag.current.get(e.pointerId);
          if (!prev) return;
          const other = [...drag.current].find(
              ([id]) => id !== e.pointerId,
            )?.[1],
            s = 16 / e.currentTarget.clientWidth;
          if (other) {
            const distance = (x: number, y: number) =>
              Math.max(1, Math.hypot(other.x - x, other.y - y));
            zoom(distance(e.clientX, e.clientY) / distance(prev.x, prev.y));
          } else
            move(
              (e.clientX - prev.x) * s,
              (e.clientY - prev.y) * s,
              e.shiftKey || orbit,
            );
          drag.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }}
        onKeyDown={(e) => {
          if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            move(
              Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft"),
              Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp"),
              orbit || e.shiftKey,
            );
          }
        }}
      />
      {failure && (
        <div role="alert">
          WebGL 2 không khả dụng. Dùng bảng số liệu và đồ thị bên dưới.
        </div>
      )}
      <div className="sc-camera">
        <button aria-pressed={orbit} onClick={() => rotate(!orbit)}>
          Xoay 3D
        </button>
        <button aria-label="Thu nhỏ" onClick={() => zoom(0.8)}>
          −
        </button>
        <button title="Đặt lại góc nhìn" onClick={() => setView(home)}>
          {Math.round(view.zoom * 100)}%
        </button>
        <button aria-label="Phóng to" onClick={() => zoom(1.25)}>
          +
        </button>
        <button
          aria-pressed={view.contrast}
          onClick={() => change({ contrast: !view.contrast })}
        >
          Tương phản
        </button>
      </div>
    </div>
  );
}
