import type { Book, Finding, Report } from "../types.ts";
export const combos = [
  ["The Necromancer", "Ice Age", "Resurrection"],
  ["Primordial Chaos", "Big Bang", "The Mammoth"],
  ["Absolute Cinema", "Panic Hour", "Famous Last Words"],
  ["Secret Society", "Silent Assassin", "The Ritual"],
  ["Broken Timeline", "Time Traveller", "Resurrection"],
];
export const curios = [
  ["Keyboard Smash", "Someone let the keyboard write the title."],
  ["The Apology", "A commit title contains “sorry”."],
  ["Trust the Process", "Five consecutive commits titled “fix”."],
  ["The Great Disappearance", "500+ lines deleted before a 90-day silence."],
  ["Christmas Miracle", "A commit landed on December 25 UTC."],
  ["The Fourth Wall", "Excavate the project you’re playing."],
  ["History Not Found", "Exactly 404 commits."],
  ["Elite Archaeologist", "Exactly 1,337 commits."],
];
export function oddities(rows: { m: string; t: number; deletions: number }[]) {
  const found = new Set<number>();
  let streak = 0;
  rows.forEach(({ m, t, deletions }, j) => {
    if (/^(asdf\w*|([a-z])\2{3,})$/i.test(m.trim())) found.add(0);
    if (/\bsorry\b/i.test(m)) found.add(1);
    streak = /^fix$/i.test(m.trim()) ? streak + 1 : 0;
    if (streak === 5) found.add(2);
    if (deletions >= 500 && rows[j + 1]?.t - t >= 90 * 86400000) found.add(3);
    if (new Date(t).toISOString().slice(5, 10) === "12-25") found.add(4);
  });
  return [...found].map((i) => curios[i][0]);
}
export function bonuses(data: Report) {
  const has = (name: string) => data.finds.some((f) => f.card === name);
  const out = combos
    .filter(([, a, b]) => has(a) && has(b))
    .map(([name]) => name);
  out.push(...(data.oddities || []));
  if (
    data.repo.toLowerCase() === "https://github.com/androdotdev/git-archaeology"
  )
    out.push(curios[5][0]);
  if (!data.truncated && data.commits === 404) out.push(curios[6][0]);
  if (!data.truncated && data.commits === 1337) out.push(curios[7][0]);
  return out;
}
export function empty(): Book {
  return { repos: [], cards: [], answers: {}, daily: null };
}
export function stats(book: Book) {
  const played = Object.values(book.answers);
  const correct = played.filter(Boolean).length;
  const xp = book.repos.length * 20 + book.cards.length * 10 + correct * 5;
  const rank = [
    "Dirt Digger",
    "Fossil Hunter",
    "Relic Keeper",
    "Git Historian",
    "Ancient Architect",
  ][Math.min(4, Math.floor(xp / 100))];
  return { xp, rank, correct, total: played.length };
}
export function collect(book: Book, report: Report): Book {
  const unique = (arr: string[]) => [...new Set(arr)];
  return {
    ...book,
    repos: unique([...book.repos, report.repo.toLowerCase()]),
    cards: unique([
      ...book.cards,
      ...report.finds.map((f) => f.card),
      ...bonuses(report),
    ]),
  };
}
export function mystery(reports: Report[], day: string) {
  let seed = Date.parse(day) / 86400000;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pool = reports
    .slice()
    .sort((a, b) => a.repo.localeCompare(b.repo, "en"));
  const choices = Array.from(
    { length: 5 },
    () => pool.splice(Math.floor(random() * pool.length), 1)[0],
  );
  return { choices, answer: choices[Math.floor(random() * 5)] };
}
export function question(find: Finding) {
  const prompts: Record<string, [string, string]> = {
    "Big Bang": ["How many lines arrived in the first commit?", "lines"],
    "The Mammoth": ["How large was the biggest non-merge change?", "lines"],
    "Panic Hour": ["How many commits fit into the busiest hour?", "commits"],
    "Ice Age": ["How long was the longest silence?", "days"],
    Resurrection: ["How long before the comeback?", "days"],
    "Silent Assassin": [
      "How many lines vanished under a one-word title?",
      "lines",
    ],
  };
  const prompt = prompts[find.card];
  if (!prompt) return null;
  const answer = Number(find.story.match(/\d+/)?.[0]);
  if (!answer) return null;
  const seed = parseInt(find.evidence?.[0]?.url.slice(-5), 16) || answer;
  const alternatives = [
    [1.5, 3.2],
    [0.7, 1.65],
    [0.45, 0.76],
  ][seed % 3];
  const options = [
    ...alternatives.map((mult) => Math.round(answer * mult)),
    answer,
  ];
  const n = Math.floor(seed / 3) % 3;
  return {
    prompt: prompt[0],
    unit: prompt[1],
    answer,
    options: [...options.slice(n), ...options.slice(0, n)],
  };
}
