import { CalendarDays, ChevronRight } from "lucide-react";
import type { Report } from "./types.ts";
import archive from "./data/archive.json";
const projects: Record<string, string> = {
  "json-flow": "Visualizing logic from JSON schemas",
  relay: "Sharing HTML pages with short links",
  BlogIt: "Building a quieter way to read the web",
  "git-archaeology": "Turning Git history into a digging game",
};
export function Archive({
  busy,
  start,
}: {
  busy: boolean;
  start: (report: Report, saved: boolean) => void;
}) {
  return (
    <section className="popular" aria-labelledby="archive-title">
      <div className="row">
        <CalendarDays />
        <h2 id="archive-title">My 2026</h2>
      </div>
      <p>
        @androdotdev · {archive.length} projects ·{" "}
        {archive.reduce((sum, d) => sum + d.commits, 0)} commits
      </p>
      <div className="archive">
        {archive.map((d) => {
          const name = d.repo.split("/").pop()!;
          return (
            <button
              key={d.repo}
              disabled={busy}
              onClick={() => start({ ...d, year: 2026 }, true)}
            >
              <small>
                {d.commits} commits <ChevronRight />
              </small>
              <strong>{name}</strong>
              <span>{projects[name]}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
