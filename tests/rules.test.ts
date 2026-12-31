import assert from "node:assert/strict";
import { excavate } from "../src/engine/rules.ts";
const rows = [0, 15, 30, 45, 60, 150000]
  .map((t, i) => ({
    oid: String(i),
    committedDate: new Date(t * 60000).toISOString(),
    messageHeadline: [
      "init",
      "final fix",
      "fix",
      'Revert "Revert foo"',
      "ok",
      "Minor tweaks",
    ][i],
    author: null,
    parents: { totalCount: i ? 1 : 0 },
    additions: i ? 1 : 999,
    deletions: 0,
  }))
  .reverse();
const run = (r: typeof rows, cut = false) =>
  excavate("repo", r, cut).finds.map((f) => f.card);
for (const card of [
  "Big Bang",
  "Ice Age",
  "Resurrection",
  "Famous Last Words",
  "Time Traveller",
])
  assert(run(rows).includes(card));
assert(!run(rows, true).includes("Big Bang"));
assert(!run(rows).includes("Panic Hour"));
rows[1].committedDate = new Date(59 * 60000).toISOString();
assert(run(rows).includes("Panic Hour"));
import { personality } from "../src/engine/personality.ts";
assert.equal(
  personality([
    { card: "The Mammoth", score: 95 },
    { card: "The Ritual", score: 80 },
  ]).title,
  "The Ritualist",
);
assert.equal(personality([]).title, "The Explorer");
