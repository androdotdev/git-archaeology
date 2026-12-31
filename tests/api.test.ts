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
