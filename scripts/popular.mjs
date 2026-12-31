import { execFileSync } from "node:child_process";
import { readFile, writeFile, rename } from "node:fs/promises";
import { onRequestGet } from "../functions/api/dig.js";

const target = new URL("../src/data/popular.json", import.meta.url);
const previous = await readFile(target, "utf8")
  .then(JSON.parse)
  .catch(() => null);
const token =
  process.env.GITHUB_TOKEN ||
  execFileSync("gh", ["auth", "token"], { encoding: "utf8" }).trim();
const query = `query($search:String!){
 search(query:$search,type:REPOSITORY,first:40){
 nodes{... on Repository{nameWithOwner stargazerCount isPrivate primaryLanguage{name}
 defaultBranchRef{target{... on Commit{oid history(first:1){totalCount}}}}
 }}
 }}`;
const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: "Bearer " + token,
    "User-Agent": "git-archaeology",
  },
  body: JSON.stringify({
    query,
    variables: {
      search:
        "is:public archived:false fork:false stars:>10000 size:<5000 language:JavaScript language:TypeScript sort:stars-desc",
    },
  }),
});
const payload = await response.json();
const candidates = payload.data?.search?.nodes;
if (!candidates)
  throw Error(payload.errors?.[0]?.message || "GitHub search unavailable");
const reports = [];
for (const repo of candidates) {
  const head = repo?.defaultBranchRef?.target;
  if (
    !head ||
    repo.isPrivate ||
    head.history.totalCount > 1200 ||
    head.history.totalCount < 50
  )
    continue;
  const slug = repo.nameWithOwner;
  const url = "https://github.com/" + slug;
  const old = previous?.reports.find(
    (x) => x.repo === url && x.head === head.oid,
  );
  let report = old;
  if (!report || process.argv.includes("--force")) {
    console.log("Excavating", slug, head.history.totalCount);
    const r = await onRequestGet({
      request: new Request(
        "https://localhost/api/dig?repo=" + encodeURIComponent(slug),
      ),
      env: { GITHUB_TOKEN: token },
    });
    if (!r.ok) {
      console.warn(slug, r.status);
      continue;
    }
    report = await r.json();
  }
  if (report.truncated || report.finds.length < 5) continue;
  reports.push({
    ...report,
    stars: repo.stargazerCount,
    language: repo.primaryLanguage?.name,
  });
  if (reports.length === 3) break;
}
if (reports.length !== 3)
  throw Error("Incomplete selection. Retaining existing snapshot.");
const temp = new URL("popular.tmp", target);
await writeFile(
  temp,
  JSON.stringify({ checkedAt: new Date().toISOString(), reports }, null, 2) +
    "\n",
);
await rename(temp, target);
console.log(
  "Popular digs:",
  reports.map((r) => r.repo),
);
