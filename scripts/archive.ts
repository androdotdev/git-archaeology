import { writeFile } from "node:fs/promises";
import { onRequestGet } from "../functions/api/dig.ts";
import type { Report } from "../src/types.ts";
const archive = [];
for (const name of ["json-flow", "relay", "BlogIt", "git-archaeology"]) {
  const request = new Request(
    "https://example.org/api/dig?year=2026&repo=androdotdev/" + name,
  );
  const response = await onRequestGet({
    request,
    env: { GITHUB_TOKEN: process.env.GITHUB_TOKEN },
  });
  if (!response.ok) throw Error(await response.text());
  const report: Report = await response.json();
  console.log(name, report.commits, report.pack);
  archive.push(report);
}
await writeFile(
  new URL("../src/data/archive.json", import.meta.url),
  JSON.stringify(archive, null, 2) + "\n",
);
