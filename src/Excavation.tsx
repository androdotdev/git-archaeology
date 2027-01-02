import { useState } from "react";
import { toPng } from "html-to-image";
import {
  ChevronRight,
  ArrowLeft,
  Volume2,
  VolumeX,
  Download,
} from "lucide-react";
import { layers } from "./layers.ts";
import {
  useExcavation,
  type DigProps,
  type DigState,
} from "./useExcavation.ts";
import { Prediction, Bonus } from "./Journal.tsx";
import { personality } from "./engine/personality.ts";
import { MiningBlock } from "./MiningBlock.tsx";
import { Icon, names, colors, short, Block, fieldNotes } from "./artifacts.tsx";
import type { Progress, Report, Finding } from "./types.ts";
type View = Progress & { data: Report; dig: DigState };
function Recap({ data, dig }: { data: Report; dig: DigState }) {
  const { finds, go } = dig;
  const profile = personality(data.finds);
  return (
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
        <small>Git Archaeology · {data.year} Repo personality</small>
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
  );
}
function Artifact({
  data,
  book,
  update,
  f,
}: Progress & { data: Report; f: Finding }) {
  const i = names.indexOf(f.card);
  return (
    <article key={f.card} className="card" style={{ "--c": colors[i] }}>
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
      <Prediction book={book} update={update} data={data} find={f} opened />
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
  );
}
function Stage({ data, dig, book, update }: View) {
  const { level, finds, go, opened, material, diamond, mine, hits } = dig;
  const f = finds[level];
  return (
    <>
      <div className="depth" aria-label="Excavation progress">
        {finds.map((item, j) => (
          <button
            key={item.card}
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
          <Artifact
            key={f.card}
            data={data}
            f={f}
            book={book}
            update={update}
          />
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
  );
}
function Controls({ dig, download }: { dig: DigState; download: () => void }) {
  const { level, finds, go, opened, done, mine, material, hits } = dig;
  return (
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
        onClick={done ? download : level < opened ? () => go(level + 1) : mine}
      >
        {done ? (
          <>
            <Download />
            Save image
          </>
        ) : level < opened ? (
          <>
            {level === finds.length - 1 ? "Mine diamond ore" : "Dig deeper"}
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
  );
}
function DigToolbar({ dig, onBack }: { dig: DigState; onBack: () => void }) {
  const { sound, changeSound, finds, done, go } = dig;
  return (
    <div className="row">
      <button onClick={onBack}>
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
  );
}
function ReportHeading({ data, saved }: Pick<DigProps, "data" | "saved">) {
  return (
    <>
      <small>
        {data.year ? "2026" : data.stars ? "Cached" : saved ? "Saved" : "Live"}{" "}
        dig · {data.commits} commits{" "}
        {data.truncated ? " · Partial history" : ""}
      </small>
      <h2>{short(data)}</h2>
    </>
  );
}
export function Excavation(props: DigProps) {
  const dig = useExcavation(props);
  const { moving, data, saved, onBack, book, update } = props;
  const { level, opened, done, material, shaft, finds, report } = dig;
  const [error, warn] = useState("");
  async function download() {
    if (!report.current) return;
    try {
      const a = document.createElement("a");
      a.download =
        short(data).replace("/", "-") + (data.year ? "-2026.png" : ".png");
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
  return (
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
      <DigToolbar dig={dig} onBack={onBack} />
      <div className="report" ref={report}>
        <ReportHeading data={data} saved={saved} />
        {!finds.length ? (
          <p>No cards unlocked yet. Try a repo with a longer history.</p>
        ) : done ? (
          <Recap data={data} dig={dig} />
        ) : (
          <Stage data={data} dig={dig} book={book} update={update} />
        )}
      </div>
      {!!finds.length && <Controls download={download} dig={dig} />}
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
  );
}
