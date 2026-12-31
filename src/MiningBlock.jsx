import React, { useEffect, useRef } from "react";
export function MiningBlock({ level, hits, children }) {
  const canvas = useRef(null);
  const current = useRef(hits);
  current.current = hits;
  useEffect(() => {
    const node = canvas.current;
    let active = true;
    if (!window.WebGL2RenderingContext) return;
    import("./scene.js")
      .then(({ mount }) => active && mount(node, level, current.current))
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
