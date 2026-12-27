import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const ColorField = lazy(() => import("./ColorField.tsx"));

// The page, including the drawing example, works without a graphics context.
class StillBackground extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function HeroLight() {
  const host = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState(false);
  useEffect(() => {
    const el = host.current!;
    const quiet = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    if (
      connection?.saveData ||
      !window.IntersectionObserver ||
      !window.WebGL2RenderingContext
    )
      return;
    let supported: boolean | undefined;
    let visible = false;
    function update() {
      if (!visible || quiet.matches || document.hidden) {
        setPlay(false);
        return;
      }
      if (supported === undefined) {
        const gl = document
          .createElement("canvas")
          .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
        supported = !!gl;
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
      }
      setPlay(supported);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(el);
    quiet.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      quiet.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return (
    <div className="hero-light" ref={host} aria-hidden="true">
      {play && (
        <StillBackground>
          <Suspense fallback={null}>
            <ColorField />
          </Suspense>
        </StillBackground>
      )}
    </div>
  );
}
