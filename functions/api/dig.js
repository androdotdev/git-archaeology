import { excavate } from "../../src/engine/rules.mjs";
const query = `query($owner:String!,$name:String!,$ref:String!,$cursor:String){
 repository(owner:$owner,name:$name){isPrivate object(expression:$ref){... on Commit{
 history(first:100,after:$cursor){pageInfo{hasNextPage endCursor}
 nodes{oid committedDate messageHeadline additions deletions author{user{login}} parents(first:1){totalCount}}}
 }}}}`;
export async function onRequestGet({ request, env }) {
  const fail = (error, status) => Response.json({ error }, { status });
  const slug = new URL(request.url).searchParams.get("repo");
  if (!/^[\w-]{1,39}\/[\w.-]{1,100}$/.test(slug))
    return fail("Enter owner/repository or a public GitHub URL.", 400);
  if (!env.GITHUB_TOKEN)
    return fail(
      "Live digs need a server GitHub token. Try a popular dig below.",
      503,
    );
  const [owner, name] = slug.split("/");
  const rows = [];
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
          variables: { owner, name, ref, cursor },
        }),
        signal: request.signal,
      });
      if (!response.ok)
        return fail(
          "GitHub declined this request. Check server credentials or rate limits.",
          502,
        );
      const payload = await response.json();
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
        return fail("No commits found on the default branch.", 422);
      rows.push(...h.nodes);
      if (!key) {
        ref = rows[0].oid;
        key = "v2:" + slug.toLowerCase() + ":" + ref;
        const cached = await env.DIGS?.get(key, "json");
        if (cached) return Response.json(cached);
      }
      cursor = h.pageInfo.endCursor;
      more = h.pageInfo.hasNextPage;
    } while (more && rows.length < 3000);
    const result = excavate("https://github.com/" + slug, rows, more);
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
