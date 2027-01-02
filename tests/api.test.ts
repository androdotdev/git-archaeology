import popular from "../src/data/popular.json" with { type: "json" };
const cached = { ...popular.reports[0], head: "abc" };
import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet } from "../functions/api/dig.ts";
const get = (
  repo: string,
  env: Parameters<typeof onRequestGet>[0]["env"] = {},
) =>
  onRequestGet({
    request: new Request("https://example.org/api/dig?repo=" + repo),
    env,
  });
test("rejects invalid repositories and handles absent secrets", async () => {
  assert.equal((await get("invalid")).status, 400);
  assert.equal((await get("org/repo")).status, 503);
});
test("public HEAD cache avoids a second page and never serves private repos", async (t) => {
  let hidden = false;
  const DIGS = {
    put: async () => {
      throw Error("Unexpected cache write");
    },
    get: async (key: string) => {
      assert.equal(key, "v2:org/repo:abc");
      return cached;
    },
  };
  const env = { GITHUB_TOKEN: "mock", DIGS };
  const request = t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      data: {
        repository: {
          isPrivate: hidden,
          object: {
            oid: "abc",
            history: {
              nodes: [{ oid: "abc" }],
              pageInfo: { hasNextPage: true },
            },
          },
        },
      },
    }),
  );
  assert.deepEqual(await (await get("Org/Repo", env)).json(), cached);
  assert.equal(request.mock.callCount(), 1);
  hidden = true;
  assert.equal((await get("Org/Repo", env)).status, 404);
});
test("2026 uses UTC history bounds, distinct cache and a pinned branch tip", async (t) => {
  const refs: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, init: RequestInit) => {
      const { variables: v } = JSON.parse(String(init.body));
      assert.equal(v.since, "2026-01-01T00:00:00Z");
      assert.equal(v.until, "2026-12-31T23:59:59Z");
      refs.push(v.ref);
      const history = {
        nodes: [
          {
            oid: "year" + refs.length,
            committedDate: "2026-03-01T00:00:00Z",
            messageHeadline: "update",
            parents: { totalCount: 1 },
            additions: 1,
            deletions: 0,
          },
        ],
        pageInfo: { endCursor: "next", hasNextPage: refs.length === 1 },
      };
      return Response.json({
        data: {
          repository: { isPrivate: false, object: { oid: "tip", history } },
        },
      });
    },
  );
  const result = await get("Org/Repo&year=2026", {
    GITHUB_TOKEN: "mock",
    DIGS: {
      get: async (key) => {
        assert.equal(key, "v2:2026:org/repo:tip");
        return null;
      },
      put: async () => {},
    },
  });
  assert.deepEqual(refs, ["HEAD", "tip"]);
  const report = await result.json();
  assert.equal(report.year, 2026);
  assert.equal(report.commits, 2);
  assert.equal((await get("Org/Repo&year=2025")).status, 400);
});
