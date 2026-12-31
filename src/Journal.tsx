import type { Book, Progress, Report, Finding } from "./types.ts";
type GuideProps = {
  book: Book;
  names: string[];
  Icon: ComponentType<{ i: number }>;
};
import { useState, type ComponentType } from "react";
import { Award, LockKeyhole, Sparkles, Copy, Skull } from "lucide-react";
import {
  empty,
  stats,
  combos,
  curios,
  bonuses,
  mystery,
  question,
} from "./engine/journal.ts";
import "./journal.css";

const key = "excavations-v1";
export function useJournal() {
  const [book, set] = useState<Book>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null") || empty();
    } catch {
      return empty();
    }
  });
  function update(next: Book) {
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }
  return [book, update] as const;
}
const secrets = [
  ...combos.map(([title, a, b]) => [title, a + " + " + b]),
  ...curios,
];
export function Journal({
  book,
  names,
  clues,
  Icon,
}: GuideProps & { clues: string[] }) {
  const { rank, xp, total, correct } = stats(book);
  const [tab, select] = useState(0);
  const [focus, pick] = useState(0);
  const tabs = ["Artifacts", "Combos", "Curios"];
  const deck = [
    names.map((n, j) => [n, clues[j]]),
    secrets.slice(0, combos.length),
    curios,
  ][tab];
  const Glyph = tab === 1 ? Sparkles : Skull;
  const known = (n: string) => book.cards.includes(n);
  return (
    <div className="journal">
      <div className="passport">
        <Award />
        <div>
          <small>Archaeologist passport</small>
          <h3>{rank}</h3>
        </div>
        <strong>{xp} XP</strong>
      </div>
      <div className="numbers">
        <div>
          <b>{book.repos.length}</b>Repos
        </div>
        <div>
          <b>
            {book.cards.length}/{names.length + secrets.length}
          </b>
          Collected
        </div>
        <div>
          <b>
            {correct}/{total}
          </b>
          Correct
        </div>
      </div>
      <div className="tabs">
        {tabs.map((title, j) => (
          <button
            key={title}
            aria-pressed={tab === j}
            onClick={() => {
              select(j);
              pick(0);
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <div className="album">
        {deck.map(([name], i) => (
          <button
            key={name}
            title={known(name) ? name : "Inspect hint"}
            aria-label={known(name) ? name : "Hint " + (i + 1)}
            aria-pressed={focus === i}
            className={known(name) ? "" : "unknown"}
            onClick={() => pick(i)}
          >
            {tab ? <Glyph /> : <Icon i={i} />}
            {!known(name) && <LockKeyhole />}
          </button>
        ))}
      </div>
      <div className="hint" aria-live="polite">
        <b>
          {known(deck[focus][0])
            ? deck[focus][0]
            : "Locked · " + tabs[tab] + " #" + (focus + 1)}
        </b>
        <br />
        {deck[focus][1]}
      </div>
      <p>
        Reach bedrock to collect a repo’s finds. Earn 20 XP per new repo, 10 per
        new collectible and 5 per correct prediction. Saved on this device.
      </p>
    </div>
  );
}
export function Bonus({ data }: { data: Report }) {
  const badges = bonuses(data);
  if (!badges.length) return null;
  return (
    <div className="bonus">
      <small>Bonus discoveries</small>
      {badges.map((n) => (
        <div key={n}>
          {combos.some((c) => c[0] === n) ? <Sparkles /> : <Skull />}
          <div>
            <b>{n}</b>
            <br />
            {secrets.find((c) => c[0] === n)?.[1]}
          </div>
        </div>
      ))}
    </div>
  );
}
export function Prediction({
  book,
  update,
  data,
  find,
  opened,
}: Progress & { data: Report; find: Finding; opened?: boolean }) {
  const q = question(find);
  if (!q) return null;
  if (
    ["Ice Age", "Resurrection"].includes(find.card) &&
    data.finds.find((x) => ["Ice Age", "Resurrection"].includes(x.card)) !==
      find
  )
    return null;
  const id = data.head + ":" + find.card;
  const answer = book.answers[id];
  if (opened)
    return answer === undefined ? null : (
      <small>
        {answer ? "Correct · +5 XP" : "Answer · " + q.answer + " " + q.unit}
      </small>
    );
  if (answer !== undefined)
    return (
      <p className="prediction">Guess saved. Break the block to check it.</p>
    );
  return (
    <details className="prediction">
      <summary>Guess before reveal · +5 XP</summary>
      <p>{q.prompt}</p>
      <div>
        {q.options.map((n) => (
          <button
            key={n}
            onClick={() =>
              update({
                ...book,
                answers: { ...book.answers, [id]: n === q.answer },
              })
            }
          >
            {n} {q.unit}
          </button>
        ))}
      </div>
    </details>
  );
}
export function Daily({
  reports,
  book,
  update,
  Icon,
  names,
  play,
}: Progress & GuideProps & { reports: Report[]; play: (d: Report) => void }) {
  const day = new Date().toISOString().slice(0, 10);
  const { choices, answer } = mystery(reports, day);
  const [copied, setCopied] = useState("");
  const attempts = book.daily?.day === day ? book.daily.guesses : [];
  const guessed = new Set(attempts);
  const over = guessed.has(answer.repo);
  const [owner, repo] = answer.repo.slice(19).split("/");
  const clues = [
    /[-_.]/.test(repo)
      ? "The repo name contains punctuation."
      : "Only letters and digits in the repo name.",
    "The owner’s handle has " + owner.length + " characters.",
    "The repo name starts with “" + repo[0] + "”.",
    "The owner’s handle ends in “" + owner.at(-1) + "”.",
    "The repo name is " + repo + ".",
  ];
  const share = over
    ? "Git Archaeology · " +
      day +
      "\n" +
      attempts.map((r) => (r === answer.repo ? "🟩" : "🟫")).join("") +
      "⬛".repeat(5 - attempts.length) +
      "\n" +
      location.origin
    : "";
  async function copy() {
    try {
      await navigator.clipboard.writeText(share);
      setCopied("Copied");
    } catch {
      setCopied("Select to copy");
    }
  }
  return (
    <div className="daily">
      <small>{day} · Resets at midnight UTC</small>
      <p>
        {over
          ? "You found the mystery repository in " +
            attempts.length +
            (attempts.length === 1 ? " guess." : " guesses.")
          : "Which repo left these traces? Each miss uncovers another clue."}
      </p>
      <div className="cluelist">
        {answer.finds
          .slice(0, Math.min(5, attempts.length + (over ? 0 : 1)))
          .map((f, index) => (
            <div key={f.card}>
              <Icon i={names.indexOf(f.card)} />
              <div>
                <b>{f.card}</b>
                <br />
                {f.story}
                <div className="extra-clue">{clues[index]}</div>
              </div>
            </div>
          ))}
      </div>
      {over ? (
        <>
          <h3>{answer.repo.slice(19)}</h3>
          <button className="gold" onClick={() => play(answer)}>
            Excavate this repo
          </button>
          <button className="copy" onClick={copy}>
            <Copy />
            {copied || "Copy result"}
          </button>
          {copied === "Select to copy" && (
            <label>
              Daily mystery result to copy
              <textarea readOnly value={share} />
            </label>
          )}
        </>
      ) : (
        choices.map((d) => (
          <button
            className="option"
            key={d.repo}
            disabled={guessed.has(d.repo)}
            onClick={() =>
              update({
                ...book,
                daily: { day, guesses: [...attempts, d.repo] },
              })
            }
          >
            {d.repo.slice(19)}
          </button>
        ))
      )}
    </div>
  );
}
