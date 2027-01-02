import { useRef, useState } from "react";
import {
  Pickaxe,
  CalendarSearch,
  NotebookTabs,
  BookOpen,
  HelpCircle,
  X,
} from "lucide-react";
import { Daily, Journal, useJournal } from "./Journal.tsx";
import { Home, type Deck } from "./Home.tsx";
import { Excavation } from "./Excavation.tsx";
import { names, clues, Icon } from "./artifacts.tsx";
import type { Report } from "./types.ts";
import { normalizeRepo, indexReports, shuffle } from "./catalog.ts";
import { layers } from "./layers.ts";
import popular from "./data/popular.json";
import { createRoot } from "react-dom/client";
import "@fontsource/jersey-10/latin-400.css";
import "@fontsource/space-grotesk/latin-500.css";
import "./style.css";
const demos = Object.values(
  import.meta.glob<Report>("./data/examples/*.json", {
    eager: true,
    import: "default",
  }),
);
import archive from "./data/archive.json";
const yearCache = indexReports(
  archive.map((d) => ({ ...d, year: 2026 as const })),
);
const cache = indexReports([...demos, ...popular.reports]);
function App() {
  const [annual, setAnnual] = useState(
    () => new URL(location.href).searchParams.get("year") === "2026",
  );
  function selectYear(enabled: boolean) {
    const url = new URL(location.href);
    if (enabled) url.searchParams.set("year", "2026");
    else url.searchParams.delete("year");
    history.replaceState(null, "", url);
    setAnnual(enabled);
    warn("");
  }
  const [book, update] = useJournal();
  const taps = useRef(0);
  function home() {
    if (++taps.current === 7) {
      document.body.classList.toggle("cursed");
      taps.current = 0;
    }
    start();
  }

  const [deck, deal] = useState<Deck>(() => ({
    list: shuffle(popular.reports),
    offset: 0,
  }));
  const [data, set] = useState<Report>(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [panel, show] = useState(""),
    [saved, mark] = useState(false);
  const [moving, lock] = useState(false);
  const [session, reset] = useState(0);
  const modal = useRef<HTMLDialogElement>(null),
    cancel = useRef<AbortController>(null);
  function info(title: string) {
    show(title);
    modal.current?.showModal();
  }
  function start(result?: Report, demo = false) {
    set(result);
    mark(demo);
    warn("");
    reset((n) => n + 1);
    lock(false);
    window.scrollTo(0, 0);
  }
  async function dig(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const repo = normalizeRepo(
      String(new FormData(e.currentTarget).get("repo")),
    );
    const cached = (annual ? yearCache : cache).get(repo.toLowerCase());
    if (cached) return start(cached, true);
    wait(true);
    warn("");
    cancel.current = new AbortController();
    try {
      const r = await fetch(
        "/api/dig?repo=" +
          encodeURIComponent(repo) +
          (annual ? "&year=2026" : ""),
        {
          signal: cancel.current.signal,
        },
      );
      const d = await r.json();
      if (!r.ok) warn(d.error);
      else start(d);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        warn("Live digs unavailable. Try a popular dig.");
    } finally {
      wait(false);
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
        <Home
          annual={annual}
          selectYear={selectYear}
          busy={busy}
          error={error}
          start={start}
          info={info}
          dig={dig}
          cancel={() => cancel.current?.abort()}
          deck={deck}
          deal={deal}
        />
      ) : (
        <Excavation
          key={session}
          data={data}
          saved={saved}
          moving={moving}
          lock={lock}
          book={book}
          update={update}
          onBack={() => start()}
        />
      )}
      <dialog ref={modal} aria-labelledby="panel-heading">
        <button aria-label="Close" onClick={() => modal.current?.close()}>
          <X />
        </button>
        <h2 id="panel-heading">{panel}</h2>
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
              modal.current?.close();
              start(d, true);
            }}
          />
        ) : panel === "How to play" ? (
          <p>
            Paste a public GitHub URL or pick a popular dig. Strike each block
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
              <div className="entry" key={name}>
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
createRoot(document.getElementById("root")!).render(<App />);
