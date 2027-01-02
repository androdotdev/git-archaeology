import type { Commit, Report } from "../../src/types.ts";
interface Env {
  GITHUB_TOKEN?: string;
  DIGS?: {
    get(key: string, format: "json"): Promise<Report | null>;
    put(
      key: string,
      value: string,
      options: { expirationTtl: number },
    ): Promise<void>;
  };
}
interface QueryResult {
  errors?: { type: string }[];
  data?: {
    repository?: {
      isPrivate: boolean;
      object?: {
        oid: string;
        history: {
          nodes: Commit[];
          pageInfo: { endCursor: string | null; hasNextPage: boolean };
        };
      };
    };
  };
}
import { excavate } from "../../src/engine/rules.ts";
const query = `query($owner:String!,$name:String!,$ref:String!,$cursor:String,$since:GitTimestamp,$until:GitTimestamp){
 repository(owner:$owner,name:$name){isPrivate object(expression:$ref){... on Commit{oid
 history(first:100,after:$cursor,since:$since,until:$until){pageInfo{hasNextPage endCursor}
 nodes{oid committedDate messageHeadline additions deletions author{user{login}} parents(first:1){totalCount}}}
 }}}}`;
export async function onRequestGet({
  request,
  env,
}: {
  request: Request;
  env: Env;
}) {
  const fail = (error: string, status: number) =>
    Response.json({ error }, { status });
  const params = new URL(request.url).searchParams;
  const slug = params.get("repo");
  const annual = params.get("year") === "2026";
  if (params.has("year") && !annual)
    return fail("Choose 2026 or full history.", 400);
  const range = annual
    ? { since: "2026-01-01T00:00:00Z", until: "2026-12-31T23:59:59Z" }
    : {};
  if (!slug || !/^[\w-]{1,39}\/[\w.-]{1,100}$/.test(slug))
    return fail("Enter owner/repository or a public GitHub URL.", 400);
  if (!env.GITHUB_TOKEN)
    return fail(
      "Live digs need a server GitHub token. Try a popular dig below.",
      503,
    );
  const [owner, name] = slug.split("/");
  const rows: Commit[] = [];
  let ref = "HEAD",
    cursor,
    more,
    key;
  try {
    do {
      const response = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + env.GITHUB_TOKEN,
          "User-Agent": "git-archaeology",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          variables: { owner, name, ref, cursor, ...range },
        }),
        signal: request.signal,
      });
      if (!response.ok)
        return fail(
          "GitHub declined this request. Check server credentials or rate limits.",
          502,
        );
      const payload: QueryResult = await response.json();
      const repo = payload.data?.repository;
      if (payload.errors?.some((e) => e.type !== "NOT_FOUND"))
        return fail(
          "GitHub could not return the history. Try again later.",
          502,
        );
      if (!repo || repo.isPrivate)
        return fail("Public repository not found. Check the name.", 404);
      const h = repo.object?.history;
      if (!h?.nodes.length)
        return fail(
          annual
            ? "No commits in 2026 on the default branch."
            : "No commits found on the default branch.",
          422,
        );
      rows.push(...h.nodes);
      if (!key) {
        ref = repo.object!.oid;
        key = (annual ? "v2:2026:" : "v2:") + slug.toLowerCase() + ":" + ref;
        const cached = await env.DIGS?.get(key, "json");
        if (cached) return Response.json(cached);
      }
      cursor = h.pageInfo.endCursor;
      more = h.pageInfo.hasNextPage;
    } while (more && rows.length < 3000);
    const result = excavate("https://github.com/" + slug, rows, more);
    if (annual) {
      result.year = 2026;
      result.scope = "2026 · Default branch (UTC)";
    }
    if (env.DIGS)
      await env.DIGS.put(key, JSON.stringify(result), {
        expirationTtl: 604800,
      }).catch(() => {});
    return Response.json(result);
  } catch {
    return fail(
      "GitHub connection interrupted. Try again or open a popular dig.",
      502,
    );
  }
}
