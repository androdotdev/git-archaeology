import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
// These five atlas cells have an untextured east face. Match each
// east corner to the corresponding front corner, preserving vertical UVs.
export const ids = [148, 200, 174, 125, 60];
function wrapSide({ position: p, normal, uv }) {
  for (let i = 0; i < p.count; i++) {
    if (normal.getX(i) < 0.99) continue;
    for (let j = 0; j < p.count; j++) {
      if (
        normal.getZ(j) > 0.99 &&
        Math.abs(p.getX(j) + p.getZ(i)) < 0.01 &&
        Math.abs(p.getY(j) - p.getY(i)) < 0.01
      ) {
        uv.setXY(i, uv.getX(j), uv.getY(j));
        break;
      }
    }
  }
}
export async function split() {
  const gltf = await new GLTFLoader().loadAsync(
    "/models/minecraft_block_assets.glb",
  );
  const cells = new Map();
  gltf.scene.traverse((obj) => {
    if (!obj.isMesh) return;
    const g = obj.geometry;
    const pos = g.attributes.position;
    const idx = g.index.array;
    const mat = obj.material;
    mat.map.magFilter = T.NearestFilter;
    mat.map.colorSpace = T.SRGBColorSpace;
    for (let k = 0; k < idx.length; k += 3) {
      const face = idx.slice(k, k + 3);
      const x = Math.round(
        (pos.getX(face[0]) + pos.getX(face[1]) + pos.getX(face[2])) / 90 + 13,
      );
      const y = Math.round(
        (pos.getY(face[0]) + pos.getY(face[1]) + pos.getY(face[2])) / 90 + 2,
      );
      const id = x + 20 * y;
      if (!cells.has(id)) cells.set(id, new Map());
      const cell = cells.get(id);
      if (!cell.has(obj)) cell.set(obj, []);
      cell.get(obj).push(...face);
    }
  });
  return new Map(
    [...cells.entries()]
      .sort(([a], [b]) => a - b)
      .map(([id, parts]) => {
        const group = new T.Group();
        for (const [obj, indices] of parts) {
          const g = new T.BufferGeometry();
          for (const [key, attr] of Object.entries(obj.geometry.attributes)) {
            const values = new Float32Array(indices.length * attr.itemSize);
            indices.forEach((i, k) => {
              for (let j = 0; j < attr.itemSize; j++)
                values[k * attr.itemSize + j] = attr.getComponent(i, j);
            });
            g.setAttribute(key, new T.BufferAttribute(values, attr.itemSize));
          }
          g.translate(390 - (id % 20) * 30, 60 - Math.floor(id / 20) * 30, -10);
          g.scale(0.1, 0.1, 0.1);
          g.rotateX(-Math.PI / 2);
          if (ids.includes(id)) wrapSide(g.attributes);
          group.add(new T.Mesh(g, obj.material));
        }
        return [id, group];
      }),
  );
}
