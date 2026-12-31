import test from "node:test";
import assert from "node:assert/strict";
import {
  oddities,
  collect,
  empty,
  stats,
  mystery,
  question,
} from "../src/engine/journal.ts";
import popular from "../src/data/popular.json" with { type: "json" };
test("curses, seasonal finds and bonus combos do not award duplicate XP", () => {
  const rows = ["asdf", "sorry", "fix", "fix", "fix", "fix", "fix", "hi"].map(
    (m, i) => ({
      m,
      t: Date.UTC(2026, 11, 25) + i * 1000 + (i === 7 ? 100 * 86400000 : 0),
      deletions: i === 6 ? 501 : 0,
    }),
  );
  assert.equal(oddities(rows).length, 5);
  const data = {
    ...popular.reports[0],
    oddities: [],
    repo: "https://github.com/androdotdev/git-archaeology",
    commits: 404,
    finds: [
      { story: "", score: 0, evidence: [], card: "Ice Age" },
      { story: "", score: 0, evidence: [], card: "Resurrection" },
    ],
  };
  const book = collect(empty(), data);
  assert.ok(book.cards.includes("The Necromancer"));
  assert.equal(stats(book).xp, 70);
  assert.deepEqual(collect(book, data), book);
});
test("same daily challenge from any list order and valid predictions", () => {
  const r = popular.reports;
  const day = "2026-12-31";
  const m = mystery(r, day);
  assert.deepEqual(m, mystery([...r].reverse(), day));
  assert.ok(m.choices.includes(m.answer));
  assert.equal(new Set(m.choices).size, 5);
  for (const f of r.flatMap((x) => x.finds)) {
    const q = question(f);
    if (q) {
      assert.equal(new Set(q.options).size, 3);
      assert.ok(q.options.includes(q.answer));
    }
  }
});
