import type { Commit, Finding, Report } from "../types.ts";
import { oddities } from "./journal.ts";
export function excavate(
  repo: string,
  rows: Commit[],
  truncated = false,
): Report {
  const a = rows
    .map((c) => ({
      ...c,
      t: Date.parse(c.committedDate),
      size: c.additions + c.deletions,
      m: c.messageHeadline,
      u: c.author?.user?.login,
    }))
    .sort((x, y) => x.t - y.t);
  type Row = (typeof a)[number];
  const finds: Finding[] = [],
    hour = 3600000,
    day = 24 * hour;
  function add(card: string, score: number, story: string, ...cs: Row[]) {
    finds.push({
      card,
      score,
      story,
      evidence: cs.map((c) => ({
        title: c.m,
        date: c.committedDate,
        url: repo + "/commit/" + c.oid,
      })),
    });
  }
  const max = <T>(list: T[], f: (item: T) => number) =>
    list.reduce<T | null>(
      (best, c) => (!best || f(c) > f(best) ? c : best),
      null,
    );
  const roots = a.filter((c) => c.parents.totalCount === 0);
  if (!truncated && roots.length === 1 && roots[0].additions >= 500)
    add(
      "Big Bang",
      85,
      "The first draft arrived with " +
        roots[0].additions +
        " lines. Very minimalist.",
      roots[0],
    );
  const solo = a.filter((c) => c.parents.totalCount < 2);
  const big = max(solo, (c) => c.size);
  const sizes = solo.map((c) => c.size).sort((x, y) => x - y);
  const median = Math.max(1, sizes[Math.floor(sizes.length / 2)] || 1);
  if (big && big.size >= 100 && big.size >= median * 5)
    add(
      "The Mammoth",
      Math.min(95, 40 + Math.floor(7 * Math.log2(big.size / median))),
      big.size + " lines changed in one commit. The median was " + median + ".",
      big,
    );
  const quiet = max(
    solo.filter((c) => c.m.trim().split(/\s+/).length === 1),
    (c) => c.deletions,
  );
  if (quiet && quiet.deletions >= 100)
    add(
      "Silent Assassin",
      98,
      quiet.deletions +
        " lines deleted. The commit title was “" +
        quiet.m +
        "”.",
      quiet,
    );
  let gap = 0,
    k = 0,
    l = 0,
    start = 0,
    end = 0;
  for (let i = 1; i < a.length; i++) {
    const delta = a[i].t - a[i - 1].t;
    if (delta > gap) {
      gap = delta;
      k = i;
    }
    while (a[i].t - a[l].t >= hour) l++;
    if (i - l > end - start) {
      start = l;
      end = i;
    }
  }
  const days = Math.floor(gap / day);
  if (days >= 30)
    add(
      "Ice Age",
      Math.min(90, 40 + Math.floor(days / 4)),
      days + " days between commits. The dust had time to settle.",
      a[k - 1],
      a[k],
    );
  if (days >= 90)
    add(
      "Resurrection",
      /minor|tweak|typo/i.test(a[k].m) ? 99 : 72,
      "After " + days + " days, the first words were “" + a[k].m + "”.",
      a[k - 1],
      a[k],
    );
  if (end - start >= 4)
    add(
      "Panic Hour",
      Math.min(94, 45 + 3 * (end - start)),
      end -
        start +
        1 +
        " commits in " +
        Math.ceil((a[end].t - a[start].t) / 60000) +
        " minutes. Archaeologists suspect coffee.",
      a[start],
      a[end],
    );
  const messages = new Map<string, Row[]>(),
    users = new Map<string, Row[]>();
  for (const c of solo) {
    for (const [map, key] of [
      [messages, c.m.trim().toLowerCase()],
      [users, c.u],
    ] as const) {
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    }
  }
  const ritual = max(
    [...messages.values()].filter((v) => !/^v?\d/.test(v[0].m)),
    (v) => v.length,
  );
  if (ritual && ritual.length >= 5)
    add(
      "The Ritual",
      Math.min(98, 60 + ritual.length),
      "“" +
        ritual[0].m +
        "” appears " +
        ritual.length +
        " times. A traditional local greeting.",
      ritual[0],
      ritual[ritual.length - 1],
    );
  const visitor = [...users.values()].find(
    (v) => v.length === 1 && !v[0].u?.endsWith("[bot]"),
  );
  if (visitor && !truncated)
    add(
      "Lone Visitor",
      25,
      "@" + visitor[0].u + " left one non-merge commit. A single footprint.",
      visitor[0],
    );
  const revert = solo.find((c) => /^revert ["']?revert\b/i.test(c.m));
  if (revert)
    add(
      "Time Traveller",
      99,
      "Someone undid the undo. Please keep track of your timeline.",
      revert,
    );
  const last = solo.find((c) => /\bfinal(?:ly)? fix(?:es|ed)?\b/i.test(c.m));
  const next =
    last && solo.find((c) => c.t > last.t && /\bfix(?:es|ed)?\b/i.test(c.m));
  if (next)
    add(
      "Famous Last Words",
      96,
      "The final fix was followed by another fix " +
        Math.floor((next.t - last.t) / day) +
        " days later.",
      last,
      next,
    );
  finds.sort((x, y) => y.score - x.score);
  return {
    repo,
    head: rows[0].oid,
    commits: a.length,
    oddities: oddities(a),
    truncated,
    scope: truncated
      ? "Scanned sample only"
      : "Default branch reachable history",
    finds,
    pack: finds.slice(0, 5).map((f) => f.card),
  };
}
