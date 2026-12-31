import { layers } from "./layers.ts";
export const names = [
  "Big Bang",
  "Ice Age",
  "Resurrection",
  "The Mammoth",
  "Silent Assassin",
  "Panic Hour",
  "The Ritual",
  "Lone Visitor",
  "Time Traveller",
  "Famous Last Words",
];
export const clues = [
  "500+ lines in the root commit",
  "A gap of at least 30 days",
  "First commit after 90+ days of silence",
  "100+ changed lines and at least five times the median",
  "100+ deletions with a one-word title",
  "Five or more commits in under an hour",
  "The same title at least five times",
  "One non-merge commit from a contributor",
  "A commit titled as a revert of a revert",
  "A “final fix” followed by another fix",
];
export const colors = [
  "#ff9266",
  "#72d6ff",
  "#91da77",
  "#f4bf69",
  "#cf97ff",
  "#ffca53",
  "#cd94ff",
  "#ffaf73",
  "#63dedd",
  "#fa8e91",
];
export function Icon({ i }: { i: number }) {
  return (
    <div
      className="sprite"
      style={{
        backgroundPosition: (i % 5) * 25 + "% " + (i < 5 ? 0 : 100) + "%",
      }}
    />
  );
}
export const short = (r: { repo: string }) => r.repo.slice(19);
export function Block({ level, hits }: { level: number; hits: number }) {
  const face = (side: number, transform: string) => (
    <g transform={transform}>
      {Array.from({ length: 144 }, (_, n) => {
        const x = n % 12,
          y = Math.floor(n / 12);
        const seed = Math.abs(Math.sin(n * 371 + side * 47 + level) * 9876) % 1;
        const base =
          level === 0 && side && y > 1 + Math.round(Math.sin(x * 8))
            ? "#ae6039"
            : layers[level]?.tone;
        return (
          <g key={n}>
            <rect x={x} y={y} width="1.04" height="1.04" fill={base} />
            <rect
              x={x}
              y={y}
              width="1.04"
              height="1.04"
              fill={seed > 0.88 ? "#fff4bf" : "#200d32"}
              opacity={seed > 0.88 ? 0.24 : seed * 0.35 + side * 0.13}
            />
          </g>
        );
      })}
    </g>
  );
  return (
    <svg key={hits} className="block" viewBox="0 0 160 160" aria-hidden="true">
      <path
        d="M8 44L80 8L152 44V116L80 152L8 116Z"
        stroke="#110717"
        strokeWidth="6"
      />
      {face(1, "matrix(6 3 0 6 8 44)")}
      {face(2, "matrix(6 -3 0 6 80 80)")}
      {face(0, "matrix(6 3 -6 3 80 8)")}
      <g stroke="#251128" strokeWidth="4" fill="none">
        {hits >= 1 && (
          <path d="M56 20l12 12 -6 6 18 6 -12 9 6 6 -18 9 6 15 -12 6 6 21M80 44l18 3 6 -9 18 3" />
        )}
        {hits >= 2 && (
          <path d="M80 44l18 15 -6 6 12 3 6 15 -12 12 6 18 -12 12 6 18M110 83l18 -3 6 -12 18 -6M56 68l-24 -3 -6 -12M50 89l-18 6 -24 -12M98 47l6 -18 12 -3" />
        )}
      </g>
    </svg>
  );
}
export const fieldNotes = [
  "The first draft needed its own zip code.",
  "Our carbon dating equipment went into sleep mode.",
  "Reports of this repo’s death were premature.",
  "The scroll wheel has requested a break.",
  "The deletion speaks for itself.",
  "Several cups of coffee were found at the scene.",
  "The local dialect has a familiar ring to it.",
  "One footprint. No forwarding address.",
  "Please leave the timeline as you found it.",
  "Historians dispute the meaning of “final”.",
];
