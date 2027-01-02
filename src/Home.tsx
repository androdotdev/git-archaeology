import { Archive } from "./Archive.tsx";
import { useState } from "react";
import {
  Star,
  Flame,
  Shuffle,
  Pickaxe,
  GitBranch,
  Layers,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { names, colors, Icon, clues, short } from "./artifacts.tsx";
import { nextSix } from "./catalog.ts";
import type { Report, PopularReport } from "./types.ts";
import popular from "./data/popular.json";
export type Deck = { list: PopularReport[]; offset: number };
type Props = {
  annual: boolean;
  selectYear: (enabled: boolean) => void;
  busy: boolean;
  error: string;
  start: (d: Report, saved: boolean) => void;
  info: (title: string) => void;
  dig: React.FormEventHandler<HTMLFormElement>;
  cancel: () => void;
  deck: Deck;
  deal: React.Dispatch<React.SetStateAction<Deck>>;
};
const stars = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});
export function Home({
  annual,
  selectYear,
  busy,
  error,
  start,
  info,
  dig,
  cancel,
  deck,
  deal,
}: Props) {
  const [all, expand] = useState(false);
  return (
    <main>
      <section className="hero">
        <div className="intro">
          <h1>
            Dig up your
            <br />
            <em>{annual ? "2026 commits." : "repo’s past."}</em>
          </h1>
          <p>
            Unearth forgotten commits, strange habits, and rare
            <br className="wide" /> artifacts buried in any public GitHub
            repository.
          </p>
          <div className="period" role="group" aria-label="Commit history">
            <button
              disabled={busy}
              aria-pressed={!annual}
              onClick={() => selectYear(false)}
            >
              Full history
            </button>
            <button
              disabled={busy}
              aria-pressed={annual}
              onClick={() => selectYear(true)}
            >
              2026 Expedition
            </button>
          </div>
          <form onSubmit={dig}>
            <GitBranch />
            <input
              name="repo"
              aria-label="GitHub repository"
              placeholder="github.com/owner/repo"
              required
              disabled={busy}
            />
            {busy ? (
              <button type="button" className="gold" onClick={cancel}>
                Cancel dig
              </button>
            ) : (
              <button type="submit" className="gold">
                <Pickaxe />
                Start digging
              </button>
            )}
          </form>
          <div role="status">
            {busy ? "Excavating up to 3,000 commits…" : error}
          </div>
        </div>
      </section>
      {annual ? (
        <Archive busy={busy} start={start} />
      ) : (
        <section className="popular" aria-labelledby="popular-title">
          <div className="row">
            <Flame />
            <h2 id="popular-title">Popular digs</h2>
          </div>
          <p>
            {popular.reports.length} popular repos · Cached{" "}
            {popular.checkedAt.slice(0, 10)}
          </p>
          <div className="picks">
            {deck.list.slice(deck.offset, deck.offset + 6).map((d) => {
              const [owner, repo] = short(d).split("/");
              return (
                <button
                  key={d.repo}
                  title={short(d)}
                  disabled={busy}
                  onClick={() => start(d, true)}
                >
                  <div>
                    <small>{owner} /</small>
                    <b>{repo}</b>
                    <footer>
                      <Star />
                      {stars.format(d.stars)} · {d.commits.toLocaleString("en")}{" "}
                      commits
                    </footer>
                  </div>
                  <ChevronRight />
                </button>
              );
            })}
          </div>
          <button
            className="show-all shuffle"
            disabled={busy}
            onClick={() => deal((current) => nextSix(current))}
          >
            <Shuffle />
            Shuffle
          </button>
        </section>
      )}
      <section className="collection">
        <div className="row">
          <Layers />
          <h2>Artifact cards</h2>
        </div>
        <div className="grid" id="artifacts">
          {(all ? [...names.keys()] : [0, 1, 3, 4, 2]).map((i) => (
            <button
              className="card"
              key={names[i]}
              style={{ "--c": colors[i] }}
              onClick={() => info(names[i])}
            >
              <small>№ {String(i + 1).padStart(2, "0")}</small>
              <Icon i={i} />
              <h3>{names[i]}</h3>
              <p>{clues[i]}</p>
            </button>
          ))}
        </div>
        <button
          className="show-all"
          aria-expanded={all}
          aria-controls="artifacts"
          onClick={() => expand(!all)}
        >
          {all ? "Show fewer" : "Show all"} <ChevronDown />
        </button>
      </section>
    </main>
  );
}
