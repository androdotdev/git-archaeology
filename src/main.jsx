import { layers } from "./layers.js";
import { MiningBlock } from "./MiningBlock.jsx";
import { Daily, Journal, Prediction, Bonus, useJournal } from "./Journal.jsx";
import { collect } from "./engine/journal.mjs";
import { CalendarSearch, NotebookTabs } from "lucide-react";
import { normalizeRepo, indexReports, nextSix, shuffle } from "./catalog.mjs";
import popular from "./data/popular.json";
import { Star, Flame, Shuffle } from "lucide-react";
import { personality } from "./engine/personality.mjs";
import { prepareSound, hitSound, silence } from "./sound.js";
import { swing } from "./motion.js";
import { Volume2, VolumeX } from "lucide-react";
import { flushSync } from "react-dom";
import { impact, travel, calm } from "./motion.js";
import React, { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Pickaxe,
  BookOpen,
  HelpCircle,
  ChevronDown,
  ArrowLeft,
  Download,
  X,
  GitBranch,
  Layers,
  ChevronRight,
} from "lucide-react";
import { toPng } from "html-to-image";
import "@fontsource/jersey-10/latin-400.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";
const demos = Object.values(
  import.meta.glob("./data/examples/*.json", {
    eager: true,
    import: "default",
  }),
);
const cache = indexReports([...demos, ...popular.reports]);
const names = [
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
const clues = [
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
const colors = [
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
function Icon({ i }) {
  return (
    <div
      className="sprite"
      style={{
        backgroundPosition: (i % 5) * 25 + "% " + (i < 5 ? 0 : 100) + "%",
      }}
    />
  );
}
const short = (r) => r.repo.slice(19);
function Block({ level, hits }) {
  const face = (side, transform) => (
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
const fieldNotes = [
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
function App() {
  const [book, update] = useJournal();
  const taps = useRef(0);
  function home() {
    if (++taps.current === 7) {
      document.body.classList.toggle("cursed");
      taps.current = 0;
    }
    start();
  }

  const [deck, deal] = useState(() => ({
    list: shuffle(popular.reports),
    offset: 0,
  }));
  const [sound, toggle] = useState(
    () => localStorage.getItem("dig-audio") !== "off",
  );
  function changeSound() {
    if (sound) silence();
    else prepareSound();
    localStorage.setItem("dig-audio", sound ? "off" : "on");
    toggle(!sound);
  }
  const [data, set] = useState(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [panel, show] = useState(""),
    [all, expand] = useState(false),
    [opened, reveal] = useState(0),
    [level, setLevel] = useState(0),
    [hits, strike] = useState(0),
    [saved, mark] = useState(false);
  const [moving, lock] = useState(false);
  const shaft = useRef(),
    epoch = useRef(0);
  const modal = useRef(),
    report = useRef(),
    cancel = useRef();
  function info(title) {
    show(title);
    modal.current.showModal();
  }
  function start(result, demo = false) {
    set(result);
    mark(demo);
    warn("");
    epoch.current++;
    lock(false);
    setLevel(0);
    strike(0);
    reveal(0);
    expand(false);
    window.scrollTo(0, 0);
  }
  async function dig(e) {
    e.preventDefault();
    const repo = normalizeRepo(e.target.repo.value);
    const cached = cache.get(repo.toLowerCase());
    if (cached) return start(cached, true);
    wait(true);
    warn("");
    cancel.current = new AbortController();
    try {
      const r = await fetch("/api/dig?repo=" + encodeURIComponent(repo), {
        signal: cancel.current.signal,
      });
      const d = await r.json();
      if (!r.ok) warn(d.error);
      else start(d);
    } catch (e) {
      if (e.name !== "AbortError")
        warn("Live digs unavailable. Try a saved dig.");
    } finally {
      wait(false);
    }
  }
  async function download() {
    try {
      const a = document.createElement("a");
      a.download = short(data).replace("/", "-") + ".png";
      a.href = await toPng(report.current, {
        pixelRatio: 2,
        backgroundColor: "#120d1c",
        cacheBust: false,
      });
      a.click();
    } catch {
      warn("Could not export the image. Please retry.");
    }
  }
  const finds = data?.finds.slice(0, 5);
  const profile = personality(data?.finds || []);
  const diamond = data && finds.length > 0 && level === finds.length;
  const done = data && level === finds.length + 1;
  const material = done ? 6 : diamond ? 5 : level;
  const f = finds?.[level],
    i = names.indexOf(f?.card);
  async function go(n) {
    if (moving || n === level) return;
    const id = epoch.current;
    const direction = Math.sign(n - level);
    const animate = !calm();
    lock(true);
    try {
      if (animate) {
        shaft.current.animate(
          [
            { transform: "translateY(0)" },
            { transform: "translateY(" + -direction * 260 + "px)" },
          ],
          { duration: 670, easing: "ease-in-out" },
        );
        await travel(report.current, direction, false);
      }
      if (id !== epoch.current) return;
      flushSync(() => {
        setLevel(n);
        strike(0);
        if (n === finds.length + 1) {
          reveal(finds.length);
          update(collect(book, data));
        }
      });
      if (animate) await travel(report.current, direction, true);
    } finally {
      if (id === epoch.current) lock(false);
    }
  }
  async function mine() {
    if (moving || level < opened) return;
    const id = epoch.current;
    if (sound) prepareSound();
    const block = report.current.querySelector(".block");
    const model = block.parentElement.querySelector("canvas")?.scene;
    const delay = model
      ? calm()
        ? 0
        : model.swing()
      : swing(block, material === 0);
    lock(true);
    try {
      if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
      if (id !== epoch.current) return;
      if (sound) hitSound(material, hits);
      if (model) model.strike(hits + 1, calm());
      else impact(block, hits === 2, level === 0);
      if (hits === 2) {
        if (!calm())
          await new Promise((resolve) =>
            setTimeout(resolve, model ? 540 : 330),
          );
        if (id !== epoch.current) return;
        if (diamond) {
          lock(false);
          await go(level + 1);
          return;
        }
        reveal(level + 1);
        strike(0);
      } else strike(hits + 1);
    } finally {
      if (id === epoch.current) lock(false);
    }
  }
  return (
    <>
      <header>
        <nav>
          <button className="logo" onClick={home}>
            <Pickaxe /> Git Archaeology
          </button>
          <span />
          <button
            className="daily-link"
            disabled={busy || moving}
            onClick={() => info("Daily mystery")}
            title="Daily mystery"
          >
            <CalendarSearch /> Daily mystery
          </button>
          <button
            disabled={moving}
            onClick={() => info("Field journal")}
            title="Field journal"
          >
            <NotebookTabs /> Journal
          </button>
          <button title="Field guide" onClick={() => info("Field guide")}>
            <BookOpen /> Field guide
          </button>
          <button title="How to play" onClick={() => info("How to play")}>
            <HelpCircle /> How to play
          </button>
        </nav>
      </header>
      {!data ? (
        <>
          <section className="hero">
            <main>
              <h1>
                Dig up your
                <br />
                <em>repo’s past.</em>
              </h1>
              <p>
                Unearth forgotten commits, strange habits, and rare
                <br className="wide" /> artifacts buried in any public GitHub
                repository.
              </p>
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
                  <button
                    type="button"
                    className="gold"
                    onClick={() => cancel.current.abort()}
                  >
                    Cancel dig
                  </button>
                ) : (
                  <button className="gold">
                    <Pickaxe />
                    Start digging
                  </button>
                )}
              </form>
              <div role="status">
                {busy ? "Excavating up to 3,000 commits…" : error}
              </div>
              <div className="samples">
                Saved digs{" "}
                {demos.map((d) => (
                  <button
                    key={d.repo}
                    disabled={busy}
                    onClick={() => start(d, true)}
                  >
                    {short(d).split("/")[1]}
                  </button>
                ))}
              </div>
            </main>
          </section>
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
                        {new Intl.NumberFormat("en", {
                          notation: "compact",
                          maximumFractionDigits: 1,
                        }).format(d.stars)}{" "}
                        · {d.commits.toLocaleString("en")} commits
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
              onClick={() => deal(nextSix)}
            >
              <Shuffle />
              Shuffle
            </button>
          </section>
          <main className="collection">
            <div className="row">
              <Layers />
              <h2>Artifact cards</h2>
            </div>
            <div className="grid" id="artifacts">
              {(all ? [...names.keys()] : [0, 1, 3, 4, 2]).map((i) => (
                <button
                  className="card"
                  key={i}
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
          </main>
        </>
      ) : (
        <main
          className="results"
          inert={moving}
          data-tool={
            level < opened || done ? "" : material === 0 ? "shovel" : "pickaxe"
          }
          style={{ "--tone": layers[material]?.tone || "#ffc261" }}
        >
          <div className="shaft" aria-hidden="true">
            <div ref={shaft} style={{ top: -300 - level * 260 + "px" }} />
          </div>
          <div className="row">
            <button onClick={() => start()}>
              <ArrowLeft />
              New dig
            </button>
            <span />
            <button
              className="audio"
              onClick={changeSound}
              aria-label={sound ? "Mute sound" : "Enable sound"}
              title={sound ? "Mute sound" : "Enable sound"}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            {!!finds.length && !done && (
              <button
                onClick={() => {
                  go(finds.length + 1);
                }}
              >
                Skip to bedrock <ChevronRight />
              </button>
            )}
          </div>
          <div className="report" ref={report}>
            <small>
              {data.stars ? "Cached" : saved ? "Saved" : "Live"} dig ·{" "}
              {data.commits} commits{" "}
              {data.truncated ? " · Partial history" : ""}
            </small>
            <h2>{short(data)}</h2>
            {!finds.length ? (
              <p>No cards unlocked yet. Try a repo with a longer history.</p>
            ) : done ? (
              <div className="recap">
                <div className="bedrock-seal">
                  <MiningBlock level={6} hits={0}>
                    <Block level={6} hits={0} />
                  </MiningBlock>
                </div>
                <div
                  className="persona"
                  style={{ "--accent": colors[names.indexOf(profile.source)] }}
                >
                  <small>Git Archaeology · Repo personality</small>
                  <Icon i={names.indexOf(profile.source)} />
                  <h3>{profile.title}</h3>
                  <p>{profile.tagline}</p>
                  <small>Signature finds · card scores</small>
                  {profile.traits.map((t) => (
                    <div className="trait" key={t.name}>
                      {t.name}
                      <meter value={t.score} max="100" aria-label={t.name} />
                      {t.score}
                    </div>
                  ))}
                </div>
                <Bonus data={data} />
                <p>
                  Bedrock · {finds.length} top finds of {data.finds.length}
                </p>
                {finds.map((item, j) => (
                  <button key={item.card} onClick={() => go(j)}>
                    <Icon i={names.indexOf(item.card)} />
                    {item.card}
                    <span />
                    <small>{item.score} pts</small>
                    <ChevronRight />
                  </button>
                ))}
              </div>
            ) : (
              <>
                <div className="depth" aria-label="Excavation progress">
                  {finds.map((item, j) => (
                    <button
                      key={j}
                      aria-label={"Layer " + (j + 1)}
                      aria-current={j === level ? "step" : undefined}
                      disabled={j > Math.max(level, opened)}
                      className={j < opened ? "found" : ""}
                      onClick={() => go(j)}
                    />
                  ))}
                </div>
                <small>
                  {diamond ? (
                    "Final layer"
                  ) : (
                    <>
                      Layer {level + 1} / {finds.length}
                    </>
                  )}{" "}
                  · {layers[material].name}
                </small>
                <div className="stage" aria-live="polite">
                  {level < opened ? (
                    <article
                      key={f.card}
                      className="card"
                      style={{ "--c": colors[i] }}
                    >
                      <small>
                        {f.score >= 95
                          ? "Legendary"
                          : f.score >= 80
                            ? "Epic"
                            : f.score >= 60
                              ? "Rare"
                              : "Common"}{" "}
                        · {f.score} pts
                      </small>
                      <Icon i={i} />
                      <h3>{f.card}</h3>
                      <p>{f.story}</p>
                      <Prediction
                        book={book}
                        update={update}
                        data={data}
                        find={f}
                        opened
                      />
                      <i className="aside">{fieldNotes[i]}</i>
                      <div className="proof">
                        {f.evidence.map((e) => (
                          <a
                            key={e.url}
                            title={e.title}
                            target="_blank"
                            rel="noreferrer"
                            href={e.url}
                          >
                            {e.date.slice(0, 10)} · {e.url.slice(-40, -33)} ↗
                          </a>
                        ))}
                      </div>
                    </article>
                  ) : (
                    <button
                      className="rock"
                      key={level}
                      onClick={mine}
                      aria-label="Strike block"
                    >
                      <MiningBlock level={material} hits={hits}>
                        <Block level={material} hits={hits} />
                      </MiningBlock>
                      <p>
                        {
                          [
                            diamond
                              ? "Break the diamond ore to reveal your repo personality"
                              : "Tap the block three times",
                            "Two more hits",
                            "One more hit",
                          ][hits]
                        }
                      </p>
                    </button>
                  )}
                </div>
                {!diamond && level >= opened && (
                  <Prediction
                    key={f.card}
                    book={book}
                    update={update}
                    data={data}
                    find={f}
                  />
                )}
              </>
            )}
          </div>
          {!!finds.length && (
            <div className="controls">
              <button
                disabled={!level}
                onClick={() => go(done ? finds.length - 1 : level - 1)}
              >
                <ArrowLeft />
                Climb up
              </button>
              <button
                className="gold"
                onClick={
                  done ? download : level < opened ? () => go(level + 1) : mine
                }
              >
                {done ? (
                  <>
                    <Download />
                    Save image
                  </>
                ) : level < opened ? (
                  <>
                    {level === finds.length - 1
                      ? "Mine diamond ore"
                      : "Dig deeper"}
                    <ChevronRight />
                  </>
                ) : (
                  <>
                    <img
                      width="23"
                      height="23"
                      alt=""
                      src={material === 0 ? "/shovel.svg" : "/pickaxe.svg"}
                    />
                    Mine block · {hits}/3
                  </>
                )}
              </button>
            </div>
          )}
          <p role="status">{error}</p>
          {done && data.finds.length > 5 && (
            <details>
              <summary>Other finds ({data.finds.length - 5})</summary>
              {data.finds.slice(5).map((f) => (
                <p key={f.card}>
                  <a href={f.evidence[0].url}>{f.card}</a> — {f.story}
                </p>
              ))}
            </details>
          )}
        </main>
      )}
      <dialog ref={modal}>
        <button aria-label="Close" onClick={() => modal.current.close()}>
          <X />
        </button>
        <h2>{panel}</h2>
        {panel === "Field journal" ? (
          <Journal book={book} names={names} clues={clues} Icon={Icon} />
        ) : panel === "Daily mystery" ? (
          <Daily
            book={book}
            update={update}
            Icon={Icon}
            names={names}
            reports={popular.reports}
            play={(d) => {
              modal.current.close();
              start(d, true);
            }}
          />
        ) : panel === "How to play" ? (
          <p>
            Paste a public GitHub URL or pick a saved dig. Strike each block
            three times to reveal one artifact. Dig deeper for the next find or
            climb up to revisit one. The personality card reflects the strongest
            patterns across all finds, giving distinctive habits more weight
            than commit size or gaps. At bedrock, select any find to review it.
            Follow the commit links for proof, then save your pack as an image.
            Use Guess before reveal for optional XP. Your Journal records
            discoveries at bedrock. Try Daily mystery to identify a hidden
            repository from its clues. Rarity uses rule scores. Large repos
            cover up to 3,000 commits.
          </p>
        ) : (
          names.map((name, i) =>
            panel === name || panel === "Field guide" ? (
              <div className="entry" key={i}>
                <Icon i={i} />
                <div>
                  <b>{name}</b>
                  <br />
                  {clues[i]}
                </div>
              </div>
            ) : null,
          )
        )}
        {panel === "How to play" && (
          <div className="model-credit">
            {layers.map((l) => (
              <div key={l.file}>
                <a href={"https://skfb.ly/" + l.source}>{l.title}</a> by{" "}
                {l.author}
              </div>
            ))}
            Licensed under{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
            . Models centered, scaled and animated. If the iron file is missing,
            gold ore is recolored for that layer.
          </div>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
