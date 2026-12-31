import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet } from "../functions/api/dig.js";
const get = (repo, env = {}) =>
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
    get: async (key) => {
      assert.equal(key, "v2:org/repo:abc");
      return { head: "abc" };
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
  assert.deepEqual(await (await get("Org/Repo", env)).json(), { head: "abc" });
  assert.equal(request.mock.callCount(), 1);
  hidden = true;
  assert.equal((await get("Org/Repo", env)).status, 404);
});
