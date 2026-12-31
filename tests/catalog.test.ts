import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeRepo,
  indexReports,
  shuffle,
  nextSix,
} from "../src/catalog.ts";
import popular from "../src/data/popular.json" with { type: "json" };

test("popular snapshot has 30 distinct complete packs", () => {
  assert.equal(indexReports(popular.reports).size, 30);
  assert.equal(popular.reports.length, 30);
  for (const r of popular.reports) {
    assert.equal(r.pack.length, 5);
    assert.ok(
      !r.truncated &&
        r.head &&
        r.stars &&
        r.finds.every((f) => f.evidence.length),
    );
  }
});
test("shuffle deals six at a time without repeats", () => {
  let deck = { list: shuffle(popular.reports), offset: 0 };
  const seen = new Set();
  let last: typeof deck.list = [];
  for (let i = 0; i < 5; i++) {
    last = deck.list.slice(deck.offset, deck.offset + 6);
    assert.equal(last.length, 6);
    last.forEach((x) => seen.add(x.repo));
    deck = nextSix(deck);
  }
  assert.equal(seen.size, 30);
  assert.ok(deck.list.slice(0, 6).every((x) => !last.includes(x)));
});
test("URL variants resolve to the cached slug", () => {
  for (const url of [
    " org/repo ",
    "https://github.com/Org/Repo.git/",
    "github.com/org/repo?tab=readme",
    "https://www.github.com/org/repo/#readme",
  ]) {
    assert.equal(normalizeRepo(url).toLowerCase(), "org/repo");
  }
});
