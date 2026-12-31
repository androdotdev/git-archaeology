import type { PopularReport, Report } from "../src/types.ts";
interface Candidate {
  nameWithOwner: string;
  stargazerCount: number;
  isPrivate: boolean;
  primaryLanguage?: { name: string };
  defaultBranchRef: {
    target: { oid: string; history: { totalCount: number } };
  };
}
interface SearchResult {
  data?: {
    search: {
      nodes: Candidate[];
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
    };
  };
  errors?: { message: string }[];
}
import { execFileSync } from "node:child_process";
import { readFile, writeFile, rename } from "node:fs/promises";
import { onRequestGet } from "../functions/api/dig.ts";

const target = new URL("../src/data/popular.json", import.meta.url);
const previous: { reports: PopularReport[] } | null = await readFile(
  target,
  "utf8",
)
  .then(JSON.parse)
  .catch(() => null);
const token =
  process.env.GITHUB_TOKEN ||
  execFileSync("gh", ["auth", "token"], { encoding: "utf8" }).trim();
const query = `query($search:String!, $cursor:String){
 search(query:$search,type:REPOSITORY,first:40,after:$cursor){
 pageInfo{hasNextPage endCursor}
 nodes{... on Repository{nameWithOwner stargazerCount isPrivate primaryLanguage{name}
 defaultBranchRef{target{... on Commit{oid history(first:1){totalCount}}}}
 }}
 }}`;
const reports: PopularReport[] = [],
  seen = new Set();
const count = 30;
let cursor,
  budget = 650;
async function excavateCandidate(repo: Candidate) {
  const slug = repo.nameWithOwner;
  const url = "https://github.com/" + slug;
  const head = repo.defaultBranchRef.target;
  let report: Report | undefined = previous?.reports.find(
    (x) => x.repo === url && x.head === head.oid,
  );
  if (!report || process.argv.includes("--force")) {
    const r = await onRequestGet({
      request: new Request(
        "https://localhost/api/dig?repo=" + encodeURIComponent(slug),
      ),
      env: { GITHUB_TOKEN: token },
    });
    if (!r.ok) {
      console.warn(slug, r.status);
      return;
    }
    report = (await r.json()) as Report;
  }
  if (report.truncated || report.finds.length < 5) return;
  return {
    ...report,
    stars: repo.stargazerCount,
    language: repo.primaryLanguage?.name,
  };
}
for (let page = 0; page < 20 && reports.length < count; page++) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "User-Agent": "git-archaeology",
    },
    body: JSON.stringify({
      query,
      variables: {
        cursor,
        search:
          "is:public archived:false fork:false stars:>10000 size:<5000 language:JavaScript language:TypeScript sort:stars-desc",
      },
    }),
  });
  const payload: SearchResult = await response.json();
  const result = payload.data?.search;
  if (!result)
    throw Error(payload.errors?.[0]?.message || "GitHub search unavailable");
  const candidates = result.nodes.filter((repo) => {
    const n = repo?.defaultBranchRef?.target?.history?.totalCount;
    if (
      !n ||
      repo.isPrivate ||
      n > 600 ||
      n < 50 ||
      seen.has(repo.nameWithOwner)
    )
      return false;
    seen.add(repo.nameWithOwner);
    return true;
  });
  for (let j = 0; j < candidates.length && reports.length < count;) {
    const group = candidates.slice(j, j + Math.min(4, count - reports.length));
    j += group.length;
    for (const repo of group)
      budget -= Math.ceil(
        repo.defaultBranchRef.target.history.totalCount / 100,
      );
    if (budget < 0)
      throw Error("Scan budget reached. Keeping previous snapshot.");
    reports.push(
      ...(await Promise.all(group.map(excavateCandidate))).filter(
        (x) => x !== undefined,
      ),
    );
    console.log("Ready", reports.length, "of", count);
  }
  if (!result.pageInfo.hasNextPage) break;
  cursor = result.pageInfo.endCursor;
}
if (reports.length !== count)
  throw Error("Incomplete selection. Retaining existing snapshot.");
const temp = new URL("popular.tmp", target);
await writeFile(
  temp,
  JSON.stringify({ checkedAt: new Date().toISOString(), reports }, null, 2) +
    "\n",
);
await rename(temp, target);
