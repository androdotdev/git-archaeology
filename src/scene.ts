import { layers } from "./layers.ts";
import * as T from "three";
import { standalone } from "./blocks.ts";

function pick(shovel: boolean, box: T.BoxGeometry) {
  const pivot = new T.Group();
  function bar(
    x: number,
    y: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ) {
    const part = new T.Mesh(
      box,
      new T.MeshStandardMaterial({ color, roughness: 0.7 }),
    );
    part.scale.set(w, h, d);
    part.position.set(x, y, 0);
    pivot.add(part);
  }
  bar(0, 0.68, 0.14, 1.65, 0.14, 0x663317);
  bar(-0.035, 0.68, 0.055, 1.58, 0.16, 0xedaa48);
  for (let j = 0; j < 3; j++)
    bar(0, 0.05 + j * 0.13, 0.175, 0.06, 0.18, 0x341e21);
  const steel = 0x9faac2;
  if (shovel) {
    bar(0, 1.52, 0.25, 0.29, 0.15, steel);
    bar(0, 1.83, 0.57, 0.49, 0.13, steel);
    bar(0, 2.12, 0.34, 0.12, 0.13, 0xcad7ed);
    bar(0, 1.8, 0.08, 0.46, 0.18, 0xf1f7ff);
  } else {
    for (let j = -5; j <= 5; j++) {
      const k = Math.abs(j);
      bar(
        j * 0.129,
        1.55 - Math.floor((k * k) / 6) * 0.088,
        0.132,
        k > 3 ? 0.15 : 0.24,
        0.18,
        steel,
      );
      bar(
        j * 0.129,
        1.55 - Math.floor((k * k) / 6) * 0.088 + (k > 3 ? 0.07 : 0.12),
        0.133,
        0.046,
        0.19,
        0xe2faff,
      );
    }
    bar(0, 1.54, 0.24, 0.34, 0.24, 0xd99133);
  }
  return pivot;
}
function crackMap(hits: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 48;
  const g = c.getContext("2d")!;
  g.fillStyle = "#180d23";
  for (let j = 0; j < hits * 4; j++) {
    let x = 24,
      y = 21;
    for (let k = 0; k < (hits === 1 ? 15 : 29); k++) {
      const angle = j * 2.4 + Math.sin(k * 3 + j) * 0.82;
      x += Math.cos(angle);
      y += Math.sin(angle);
      g.fillRect(Math.round(x), Math.round(y), k < 12 ? 2 : 1, k < 12 ? 2 : 1);
    }
  }
  const tex = new T.CanvasTexture(c);
  tex.magFilter = T.NearestFilter;
  return tex;
}
export async function mount(
  canvas: HTMLCanvasElement,
  level: number,
  initial: number,
) {
  const layer = layers[level];
  const template = await standalone(layer.file);
  canvas.dataset.substitute = String(template.userData.substitute);
  if (!canvas.isConnected) return;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setSize(780, 780, false);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3.65, 3.65, 3.65, -3.65, 0.1, 30);
  camera.position.z = 10;
  const light = new T.DirectionalLight(0xffedcf, 2.65);
  light.position.set(-3, 6, 4);
  const edge = new T.DirectionalLight(0xc1afff, 1.3);
  edge.position.set(4, 1, -3);
  scene.add(new T.AmbientLight(0xfffaff, 1.9), light, edge);
  const block = template.clone();
  canvas.dataset.blockId = layer.file;
  block.rotation.order = "XYZ";
  block.rotation.set(0.54, -0.76, 0);
  const box = new T.BoxGeometry();
  const maps = [null, crackMap(1), crackMap(2)];
  const overlay = new T.Mesh(
    box,
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: maps[initial] || maps[1],
    }),
  );
  overlay.scale.setScalar(2.012);
  overlay.visible = initial > 0;
  block.add(overlay);
  const tool = pick(level === 0, box);
  tool.visible = false;
  const bits = new T.InstancedMesh(box, new T.MeshStandardMaterial(), 64);
  bits.count = 0;
  bits.frustumCulled = false;
  scene.add(block, tool, bits);
  const draw = () => renderer.render(scene, camera);
  draw();
  if (level === 6)
    canvas.closest<HTMLElement>(".bedrock-seal")!.style.backgroundImage =
      "url(" + canvas.toDataURL() + ")";
  let frame: number,
    particles: {
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      size: number;
    }[] = [],
    start = 0,
    hit = 0,
    final = false;
  const dummy = new T.Object3D();
  function tick(now: number) {
    const u = (now - start) / 1000;
    const t = (now - hit) / 1000;
    tool.visible = u >= 0 && u < 0.34;
    if (tool.visible) {
      const phase = Math.min(1, u / 0.15);
      const recoil = Math.max(0, (u - 0.15) / 0.19);
      tool.rotation.set(
        0.23,
        level === 0 ? 0.25 : 0.5,
        -0.35 + phase * phase * 1.78 - recoil * 0.84,
      );
      tool.position.set(level === 0 ? 2.38 : 1.96, 0.34, 1.8);
      tool.scale.setScalar(
        Math.min(1, phase * 4, Math.max(0, (1 - recoil) * 2)),
      );
    }
    if (hit && t >= 0) {
      const bounce = Math.sin(t * 34) * Math.exp(-t * 12);
      block.rotation.y = -0.76 + bounce * 0.18;
      block.position.y = -bounce * 0.22;
      const frac = Math.min(t / (final ? 0.54 : 0.35), 1);
      particles.forEach(({ x, y, z, vx, vy, vz, size }, j) => {
        dummy.position.set(x + t * vx, y + t * vy - 12 * t * t, z + t * vz);
        dummy.rotation.set(0.54 + t * vx, -0.76 + t * vy, t * vz);
        dummy.scale.setScalar(size * (1 - frac ** 3));
        dummy.updateMatrix();
        bits.setMatrixAt(j, dummy.matrix);
      });
      bits.instanceMatrix.needsUpdate = true;
    }
    draw();
    if (u < 0.34 || (hit && t < (final ? 0.54 : 0.35)))
      frame = requestAnimationFrame(tick);
  }
  function run() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  }
  return {
    swing() {
      start = performance.now();
      run();
      return 150;
    },
    strike(n: number, reduced: boolean) {
      final = n === 3;
      overlay.visible = n < 3;
      if (!final) overlay.material.map = maps[n];
      block.visible = !final;
      if (reduced) {
        draw();
        return;
      }
      hit = performance.now();
      particles = Array.from({ length: final ? 64 : 10 }, (_, j) => {
        const piece = new T.Vector3(
          ((j % 4) - 1.5) * 0.5,
          ((Math.floor(j / 4) % 4) - 1.5) * 0.5,
          (Math.floor(j / 16) - 1.5) * 0.5,
        );
        const soil = level === 0 && piece.y < 0.6;
        const color = new T.Color(
          soil && final ? 0x945436 : layers[level].debris,
        ).multiplyScalar(0.6 + Math.random() * 0.65);
        bits.setColorAt(j, color);
        piece.applyEuler(block.rotation);
        const [x, y, z] = final ? piece.toArray() : [0.25, 0.67, 1.15];
        return {
          x,
          y,
          z,
          vx: (final ? x * 3 : 0) + Math.random() * 5 - 2.5,
          vy: Math.random() * 3.5 + 1,
          vz: Math.random() * 5 - 2.5,
          size: final ? 0.48 : 0.05 + Math.random() * 0.11,
        };
      });
      bits.count = particles.length;
      if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
      run();
    },
    dispose() {
      cancelAnimationFrame(frame);
      bits.dispose();
      bits.material.dispose();
      box.dispose();
      maps.forEach((m) => m?.dispose());
      overlay.material.dispose();
      tool.children.forEach((o) => {
        if (o instanceof T.Mesh) o.material.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
