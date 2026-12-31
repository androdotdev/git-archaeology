import type { Finding } from "../types.ts";
// Score patterns in the entire excavation, including finds outside the pack.
const types = [
  [
    "Time Traveller",
    "The Paradox",
    "Rewinds history, then rewinds the rewind.",
  ],
  [
    "Famous Last Words",
    "The Optimist",
    "Every fix is the final one. Until the next one.",
  ],
  [
    "Silent Assassin",
    "The Minimalist",
    "Deletes entire chapters with a one-word explanation.",
  ],
  ["The Ritual", "The Ritualist", "Changes the code. Keeps the incantation."],
  ["Panic Hour", "The Sprinter", "Fits a whole shift into a coffee break."],
  [
    "Big Bang",
    "The Architect",
    "Arrives at the first meeting with a building already standing.",
  ],
  [
    "Resurrection",
    "The Phoenix",
    "Returns from a long silence with another commit.",
  ],
  ["Ice Age", "The Hibernator", "Takes the long way between commits."],
  [
    "The Mammoth",
    "The Giant",
    "Likes a commit that needs its own table of contents.",
  ],
  [
    "Lone Visitor",
    "The Waystation",
    "Somebody stopped by, left one commit and rode off.",
  ],
];
export function personality(finds: Pick<Finding, "card" | "score">[]) {
  const scores = new Map(finds.map((f) => [f.card, f.score]));
  const present = types.filter(([name]) => scores.has(name));
  // Prefer distinctive behavior to size alone.
  const weight = ([name]: string[]) =>
    (scores.get(name) ?? 0) -
    (name === "The Mammoth" ? 30 : name === "Ice Age" ? 18 : 0);
  present.sort((a, b) => weight(b) - weight(a));
  const [source, title, tagline] = present[0] || [
    "",
    "The Explorer",
    "Still leaving its first footprints.",
  ];
  return {
    source,
    title,
    tagline,
    traits: present
      .slice(0, 3)
      .map(([name]) => ({ name, score: scores.get(name) ?? 0 })),
  };
}
