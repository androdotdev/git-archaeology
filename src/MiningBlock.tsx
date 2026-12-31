import type { MiningCanvas } from "./types.ts";
import { useEffect, useLayoutEffect, useRef } from "react";
export function MiningBlock({
  level,
  hits,
  children,
}: {
  level: number;
  hits: number;
  children: React.ReactNode;
}) {
  const canvas = useRef<MiningCanvas>(null);
  const current = useRef(hits);
  useLayoutEffect(() => {
    current.current = hits;
  }, [hits]);
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let active = true;
    if (!window.WebGL2RenderingContext) return;
    import("./scene.ts")
      .then(({ mount }) =>
        active ? mount(node, level, current.current) : undefined,
      )
      .then((scene) => {
        if (!scene) return;
        if (!active) {
          scene.dispose();
          return;
        }
        if (current.current) scene.strike(current.current, true);
        node.scene = scene;
        node.hidden = false;
      })
      .catch(() => {
        node.hidden = true;
      });
    return () => {
      active = false;
      node.scene?.dispose();
      delete node.scene;
    };
  }, [level]);
  return (
    <div className="mineral">
      {children}
      <canvas ref={canvas} hidden aria-hidden="true" />
    </div>
  );
}
