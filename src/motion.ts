export const calm = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

// Keep fragments in screen coordinates while the underlying block disappears.
export function impact(block: SVGElement, final: boolean, soil: boolean) {
  if (calm() || !block) return;
  const rect = block.getBoundingClientRect();
  const count = final ? 42 : 9;
  const size = rect.width;
  const cloud = document.createElement("div");
  cloud.className = "debris";
  cloud.setAttribute("aria-hidden", "true");
  document.body.append(cloud);
  const animations = [];
  for (let j = 0; j < count; j++) {
    const chip = document.createElement("i");
    const edge =
      size *
      (final ? 0.055 + Math.random() * 0.09 : 0.024 + Math.random() * 0.04);
    const depth = Math.random();
    const x = (Math.random() - 0.5) * (final ? 0.79 : 0.2);
    const y = (Math.random() - 0.5) * (final ? 0.7 : 0.15) - 0.09;
    const dx = (x * 2 + Math.random() - 0.5) * (final ? 1.15 : 0.85);
    const vy = -(0.2 + Math.random() * 0.95);
    Object.assign(chip.style, {
      width: edge + "px",
      height: edge + "px",
      left: rect.left + size * (0.5 + x) + "px",
      top: rect.top + size * (0.5 + y) + "px",
      background:
        soil && y > -0.16
          ? "#ae6039"
          : getComputedStyle(block).getPropertyValue("--tone"),
      filter: "brightness(" + (0.62 + depth * 0.65) + ")",
    });
    cloud.append(chip);
    const spin = (Math.random() - 0.5) * 640;
    const frames = Array.from({ length: 21 }, (_, k) => {
      const t = k / 20;
      return {
        transform:
          "translate(" +
          size * dx * t +
          "px," +
          size * (vy * t + 2.1 * t * t) +
          "px) rotate(" +
          spin * t +
          "deg) scale(" +
          (1 - t * t) +
          ")",
        opacity: Math.min(1, 4 * (1 - t)),
      };
    });
    animations.push(
      chip.animate(frames, {
        duration: (final ? 620 : 380) + depth * 180,
        fill: "forwards",
      }).finished,
    );
  }
  Promise.allSettled(animations).then(() => cloud.remove());
  block.closest(".stage")?.animate(
    [0, -1, 1, -0.5, 0.5, 0].map((x) => ({
      transform: "translate(" + x * (final ? 8 : 3) + "px," + x * 3 + "px)",
    })),
    180,
  );
  if (final)
    block.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.1)" },
        { transform: "scale(.65)", opacity: 0 },
      ],
      { duration: 110, fill: "forwards" },
    );
}

// Two speeds of rock passing the viewport give the shaft depth.
export function travel(node: HTMLElement, direction: number, enter: boolean) {
  const offset = "translateY(" + (enter ? direction : -direction) * 74 + "vh)";
  const far = { transform: offset, opacity: 0 };
  const near = { transform: "translateY(0)", opacity: 1 };
  return node.animate(enter ? [far, near] : [near, far], {
    duration: enter ? 390 : 280,
    easing: enter ? "cubic-bezier(.12,.75,.25,1)" : "cubic-bezier(.7,0,1,.55)",
  }).finished;
}

// Rotate about the end of the handle. Contact occurs 110 ms into the swing.
export function swing(block: SVGElement, shovel: boolean) {
  if (calm() || !block) return 0;
  const rect = block.getBoundingClientRect();
  const size = rect.width * 0.57;
  const tool = document.createElement("img");
  tool.src = shovel ? "/shovel.svg" : "/pickaxe.svg";
  tool.alt = "";
  tool.className = "swing";
  Object.assign(tool.style, {
    width: size + "px",
    left: rect.left + rect.width * 0.53 + "px",
    top: rect.top + rect.height * (shovel ? 0.43 : 0.27) + "px",
  });
  document.body.append(tool);
  const contact = shovel ? -9 : 13;
  const anim = tool.animate(
    [
      { transform: "rotate(85deg)", opacity: 0 },
      { transform: "rotate(73deg)", opacity: 1, offset: 0.19 },
      { transform: "rotate(" + contact + "deg)", opacity: 1, offset: 0.44 },
      { transform: "rotate(30deg)", opacity: 1, offset: 0.67 },
      { transform: "rotate(55deg)", opacity: 0 },
    ],
    250,
  );
  anim.finished.finally(() => tool.remove());
  return 110;
}
